import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import {
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Loader2,
  MessageSquare,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import type {
  AIBreakdownTaskDraft,
  AIChatMessage,
  BoardDetail,
  CardPriority,
} from '../../types/api'
import { ApiError, boardsApi } from '../../lib/api'
import { PRIORITY_META } from '../../lib/format'
import { useToast } from '../../contexts/ToastContext'
import { Modal } from '../Modal'
import { Avatar } from '../Avatar'

interface BoardAIModalProps {
  open: boolean
  board: BoardDetail
  onClose: () => void
  onBoardChanged: () => Promise<void>
}

interface EditableDraftTask extends AIBreakdownTaskDraft {
  _key: string
  selected: boolean
  expanded: boolean
}

type AITab = 'breakdown' | 'chat'

const CHAT_STARTERS = [
  'What should I tackle first?',
  'Spot any bottlenecks on this board',
  'Summarize our current progress',
]

function renderInlineMarkdown(text: string) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return tokens.map((token, i) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[var(--text-primary)]">
          {token.slice(2, -2)}
        </strong>
      )
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={i}
          className="rounded-md bg-black/[0.07] dark:bg-white/[0.09] px-1.5 py-0.5 text-[12px] font-mono"
        >
          {token.slice(1, -1)}
        </code>
      )
    }
    return <Fragment key={i}>{token}</Fragment>
  })
}

function FormattedReply({ content }: { content: string }) {
  const lines = content.split('\n')
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
      {lines.map((raw, idx) => {
        const line = raw.trimEnd()
        if (!line.trim()) return <div key={idx} className="h-1" />
        const bulletMatch = line.match(/^\s*[-*•]\s+(.*)$/)
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff8502]" />
              <span>{renderInlineMarkdown(bulletMatch[1])}</span>
            </div>
          )
        }
        const numberedMatch = line.match(/^\s*(\d+\.)\s+(.*)$/)
        if (numberedMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="shrink-0 font-semibold text-[#ff8502]">{numberedMatch[1]}</span>
              <span>{renderInlineMarkdown(numberedMatch[2])}</span>
            </div>
          )
        }
        return <p key={idx}>{renderInlineMarkdown(line)}</p>
      })}
    </div>
  )
}

export function BoardAIModal({
  open,
  board,
  onClose,
  onBoardChanged,
}: BoardAIModalProps) {
  const { toast } = useToast()
  const [tab, setTab] = useState<AITab>('breakdown')

  // Breakdown state
  const [goal, setGoal] = useState('')
  const [targetColumnId, setTargetColumnId] = useState<string>('')
  const [generating, setGenerating] = useState(false)
  const [breakdownError, setBreakdownError] = useState<string | null>(null)
  const [draftSummary, setDraftSummary] = useState('')
  const [draftTasks, setDraftTasks] = useState<EditableDraftTask[]>([])
  const [newSubtaskInputs, setNewSubtaskInputs] = useState<Record<string, string>>({})
  const [applying, setApplying] = useState(false)

  // Chat state
  const [messages, setMessages] = useState<AIChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [sendingChat, setSendingChat] = useState(false)
  const [chatError, setChatError] = useState<string | null>(null)
  const chatEndRef = useRef<HTMLDivElement | null>(null)

  // Reset AI state if switching to a different board
  useEffect(() => {
    setGoal('')
    setTargetColumnId('')
    setDraftSummary('')
    setDraftTasks([])
    setBreakdownError(null)
    setMessages([])
    setChatInput('')
    setChatError(null)
  }, [board.id])

  useEffect(() => {
    if (tab === 'chat' && open) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, sendingChat, tab, open])

  const sortedColumns = useMemo(
    () => [...board.columns].sort((a, b) => a.position - b.position),
    [board.columns]
  )

  const selectedCount = useMemo(
    () => draftTasks.filter((t) => t.selected).length,
    [draftTasks]
  )

  const handleGenerate = async (e?: FormEvent) => {
    e?.preventDefault()
    if (!goal.trim() || generating) return
    setGenerating(true)
    setBreakdownError(null)
    try {
      const res = await boardsApi.aiBreakdown(board.id, {
        goal: goal.trim(),
        column_id: targetColumnId ? Number(targetColumnId) : null,
      })
      setDraftSummary(res.summary)
      setDraftTasks(
        res.tasks.map((task, idx) => ({
          ...task,
          _key: `${Date.now()}-${idx}`,
          selected: true,
          expanded: idx === 0,
        }))
      )
      setNewSubtaskInputs({})
    } catch (err) {
      setBreakdownError(
        err instanceof ApiError ? err.message : 'Could not generate task breakdown.'
      )
    } finally {
      setGenerating(false)
    }
  }

  const updateDraftTask = (
    key: string,
    updater: (task: EditableDraftTask) => EditableDraftTask
  ) => {
    setDraftTasks((prev) => prev.map((t) => (t._key === key ? updater(t) : t)))
  }

  const handleAddDraftSubtask = (key: string) => {
    const text = (newSubtaskInputs[key] || '').trim()
    if (!text) return
    updateDraftTask(key, (t) => ({ ...t, subtasks: [...t.subtasks, text] }))
    setNewSubtaskInputs((prev) => ({ ...prev, [key]: '' }))
  }

  const handleApplyDraft = async () => {
    const approved = draftTasks.filter((t) => t.selected && t.title.trim())
    if (approved.length === 0 || applying) return
    setApplying(true)
    setBreakdownError(null)
    try {
      const payload: AIBreakdownTaskDraft[] = approved.map((t) => ({
        title: t.title.trim(),
        description: t.description.trim(),
        priority: t.priority,
        column_id: t.column_id,
        assignee_ids: t.assignee_ids,
        subtasks: t.subtasks.map((s) => s.trim()).filter(Boolean),
      }))
      const res = await boardsApi.aiBreakdownApply(board.id, payload)
      await onBoardChanged()
      toast(
        `Added ${res.created_count} ${res.created_count === 1 ? 'task' : 'tasks'} to your board.`,
        'success'
      )
      setDraftTasks([])
      setDraftSummary('')
      setGoal('')
      onClose()
    } catch (err) {
      setBreakdownError(
        err instanceof ApiError ? err.message : 'Failed to save generated tasks.'
      )
    } finally {
      setApplying(false)
    }
  }

  const sendChatMessage = async (rawText: string) => {
    const text = rawText.trim()
    if (!text || sendingChat) return

    const historySnapshot = [...messages]
    const nextMessages: AIChatMessage[] = [...messages, { role: 'user', content: text }]
    setMessages(nextMessages)
    setChatInput('')
    setChatError(null)
    setSendingChat(true)

    try {
      const res = await boardsApi.aiChat(board.id, {
        message: text,
        history: historySnapshot,
      })
      setMessages((prev) => [...prev, { role: 'assistant', content: res.reply }])
    } catch (err) {
      setChatError(err instanceof ApiError ? err.message : 'Failed to get AI reply.')
      setMessages(historySnapshot)
      setChatInput(text)
    } finally {
      setSendingChat(false)
    }
  }

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault()
    void sendChatMessage(chatInput)
  }

  const handleChatKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void sendChatMessage(chatInput)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title="Nudget AI"
      headerRight={
        <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-black/[0.03] dark:bg-white/[0.04] p-0.5">
          <button
            type="button"
            onClick={() => setTab('breakdown')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              tab === 'breakdown'
                ? 'bg-[#ff8502] text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Breakdown</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('chat')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              tab === 'chat'
                ? 'bg-[#ff8502] text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Chat</span>
          </button>
        </div>
      }
    >
      {/* TAB 1: GOAL BREAKDOWN */}
      {tab === 'breakdown' ? (
        <div className="space-y-5">
          {breakdownError && (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {breakdownError}
            </div>
          )}

          {draftTasks.length === 0 ? (
            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  What do you want to build or finish?
                </label>
                <textarea
                  rows={5}
                  required
                  maxLength={8000}
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="Drop a rough idea, feature spec, or assignment — Nudget AI will split it into clear cards and checklists..."
                  className="mt-1.5 w-full rounded-2xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none resize-y"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="sm:w-64">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Target Column
                  </label>
                  <select
                    value={targetColumnId}
                    onChange={(e) => setTargetColumnId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#ff8502] focus:outline-none"
                  >
                    <option value="">Auto (first active column)</option>
                    {sortedColumns.map((col) => (
                      <option key={col.id} value={col.id}>
                        {col.title}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={generating || !goal.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#ff8502] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#ff9829] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {generating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Planning...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Generate Tasks</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Summary + bulk controls */}
              <div className="rounded-2xl border border-[#ff8502]/30 bg-gradient-to-br from-[#ddb207]/[0.07] to-[#ff8502]/[0.07] p-4 space-y-3">
                {draftSummary && (
                  <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                    {draftSummary}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--text-secondary)]">
                    {selectedCount} of {draftTasks.length} tasks selected
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setDraftTasks((prev) => prev.map((t) => ({ ...t, selected: true })))
                      }
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftTasks((prev) => prev.map((t) => ({ ...t, selected: false })))
                      }
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      None
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftTasks([])
                        setDraftSummary('')
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-secondary)] hover:text-[#ff8502] cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Edit goal
                    </button>
                  </div>
                </div>
              </div>

              {/* Draft task cards */}
              <div className="space-y-2.5 max-h-[46vh] overflow-y-auto pr-1">
                {draftTasks.map((task) => {
                  const priorityMeta = PRIORITY_META[task.priority]
                  return (
                    <div
                      key={task._key}
                      className={`rounded-2xl border p-3.5 transition-colors ${
                        task.selected
                          ? 'border-[var(--border-strong)] bg-[var(--bg-panel)]'
                          : 'border-[var(--border-subtle)] bg-black/[0.015] dark:bg-white/[0.015] opacity-60'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            updateDraftTask(task._key, (t) => ({ ...t, selected: !t.selected }))
                          }
                          className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                            task.selected
                              ? 'border-[#ff8502] bg-[#ff8502] text-white'
                              : 'border-[var(--border-strong)]'
                          }`}
                          aria-label="Toggle task selection"
                        >
                          {task.selected && <Check className="h-3.5 w-3.5" />}
                        </button>

                        <div className="min-w-0 flex-1 space-y-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={task.title}
                              onChange={(e) =>
                                updateDraftTask(task._key, (t) => ({
                                  ...t,
                                  title: e.target.value,
                                }))
                              }
                              className="min-w-[180px] flex-1 rounded-lg border border-transparent bg-transparent px-1.5 py-0.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-subtle)] focus:border-[#ff8502] focus:bg-[var(--bg-surface)] focus:outline-none"
                            />

                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${priorityMeta.badge}`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${priorityMeta.dot}`} />
                              {priorityMeta.label}
                            </span>

                            {task.subtasks.length > 0 && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                                <CheckSquare className="h-3 w-3" />
                                {task.subtasks.length}
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                updateDraftTask(task._key, (t) => ({
                                  ...t,
                                  expanded: !t.expanded,
                                }))
                              }
                              className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                              aria-label="Toggle details"
                            >
                              {task.expanded ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </button>
                          </div>

                          {task.expanded && (
                            <div className="animate-fade-in space-y-3 pt-1 border-t border-[var(--border-subtle)]">
                              <textarea
                                rows={2}
                                value={task.description}
                                onChange={(e) =>
                                  updateDraftTask(task._key, (t) => ({
                                    ...t,
                                    description: e.target.value,
                                  }))
                                }
                                placeholder="Description..."
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none resize-none"
                              />

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <select
                                  value={task.priority}
                                  onChange={(e) =>
                                    updateDraftTask(task._key, (t) => ({
                                      ...t,
                                      priority: e.target.value as CardPriority,
                                    }))
                                  }
                                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[#ff8502] focus:outline-none"
                                >
                                  <option value="low">Priority: Low</option>
                                  <option value="medium">Priority: Medium</option>
                                  <option value="high">Priority: High</option>
                                  <option value="critical">Priority: Critical</option>
                                </select>

                                <select
                                  value={task.column_id ?? ''}
                                  onChange={(e) =>
                                    updateDraftTask(task._key, (t) => ({
                                      ...t,
                                      column_id: e.target.value ? Number(e.target.value) : null,
                                    }))
                                  }
                                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[#ff8502] focus:outline-none"
                                >
                                  {sortedColumns.map((col) => (
                                    <option key={col.id} value={col.id}>
                                      Column: {col.title}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              {/* Assignees */}
                              {board.members.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                  {board.members.map((m) => {
                                    const active = task.assignee_ids.includes(m.user.id)
                                    return (
                                      <button
                                        key={m.id}
                                        type="button"
                                        onClick={() =>
                                          updateDraftTask(task._key, (t) => ({
                                            ...t,
                                            assignee_ids: active
                                              ? t.assignee_ids.filter((id) => id !== m.user.id)
                                              : [...t.assignee_ids, m.user.id],
                                          }))
                                        }
                                        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                                          active
                                            ? 'border-[#ff8502] bg-[#ff8502]/12 text-[var(--text-primary)]'
                                            : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                                        }`}
                                      >
                                        <Avatar user={m.user} size="xs" />
                                        <span>{m.user.display_name || m.user.username}</span>
                                      </button>
                                    )
                                  })}
                                </div>
                              )}

                              {/* Subtasks */}
                              <div className="space-y-1.5">
                                {task.subtasks.map((sub, subIdx) => (
                                  <div
                                    key={subIdx}
                                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                                  >
                                    <span className="truncate">{sub}</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateDraftTask(task._key, (t) => ({
                                          ...t,
                                          subtasks: t.subtasks.filter((_, i) => i !== subIdx),
                                        }))
                                      }
                                      className="text-[var(--text-muted)] hover:text-red-500 cursor-pointer"
                                      aria-label="Remove subtask"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ))}

                                <div className="flex gap-1.5">
                                  <input
                                    type="text"
                                    value={newSubtaskInputs[task._key] || ''}
                                    onChange={(e) =>
                                      setNewSubtaskInputs((prev) => ({
                                        ...prev,
                                        [task._key]: e.target.value,
                                      }))
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault()
                                        handleAddDraftSubtask(task._key)
                                      }
                                    }}
                                    placeholder="Add step..."
                                    className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleAddDraftSubtask(task._key)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:border-[#ff8502] hover:text-[#ff8502] cursor-pointer"
                                  >
                                    <Plus className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Apply Bar */}
              <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => void handleGenerate()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[#ff8502] hover:text-[var(--text-primary)] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {generating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="h-3.5 w-3.5" />
                  )}
                  Regenerate
                </button>

                <button
                  type="button"
                  disabled={applying || selectedCount === 0}
                  onClick={() => void handleApplyDraft()}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#ff8502] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ff9829] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {applying ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  <span>
                    Add {selectedCount} {selectedCount === 1 ? 'Task' : 'Tasks'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* TAB 2: BOARD CHAT */
        <div className="flex flex-col h-[62vh] min-h-[380px]">
          <div className="flex-1 overflow-y-auto space-y-3 pr-1 pb-4">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center space-y-5 px-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ddb207]/20 to-[#ff8502]/20 text-[#ff8502]">
                  <Sparkles className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                    Ask about {board.title}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Sees your live columns, tasks, checklists, and team.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 max-w-lg">
                  {CHAT_STARTERS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendChatMessage(prompt)}
                      className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3.5 py-2 text-xs text-[var(--text-secondary)] hover:border-[#ff8502]/60 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {msg.role === 'user' ? (
                      <div className="max-w-[80%] rounded-2xl rounded-br-md bg-[#ff8502] px-4 py-2.5 text-sm text-white whitespace-pre-wrap">
                        {msg.content}
                      </div>
                    ) : (
                      <div className="max-w-[85%] rounded-2xl rounded-bl-md border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-4 py-3">
                        <FormattedReply content={msg.content} />
                      </div>
                    )}
                  </div>
                ))}

                {sendingChat && (
                  <div className="flex justify-start">
                    <div className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-4 py-2.5 text-xs text-[var(--text-muted)]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#ff8502]" />
                      <span>Thinking...</span>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </>
            )}
          </div>

          {chatError && (
            <div className="mb-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-600 dark:text-red-400">
              {chatError}
            </div>
          )}

          <form
            onSubmit={handleChatSubmit}
            className="flex items-end gap-2 border-t border-[var(--border-subtle)] pt-3"
          >
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([])
                  setChatError(null)
                }}
                title="Clear chat"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-red-500/40 hover:text-red-500 transition-colors cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <textarea
              rows={1}
              maxLength={4000}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={handleChatKeyDown}
              placeholder="Ask anything about this board..."
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none resize-none"
            />
            <button
              type="submit"
              disabled={sendingChat || !chatInput.trim()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ff8502] text-white hover:bg-[#ff9829] disabled:opacity-50 transition-colors cursor-pointer"
              aria-label="Send message"
            >
              {sendingChat ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
        </div>
      )}
    </Modal>
  )
}
