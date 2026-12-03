import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Activity,
  BellRing,
  Check,
  CheckSquare,
  Clock,
  Loader2,
  Plus,
  Send,
  Square,
  Trash2,
  Users,
} from 'lucide-react'
import type {
  BoardDetail,
  CardActivity,
  CardDetail,
  CardPriority,
} from '../../types/api'
import { cardsApi, subtasksApi, ApiError } from '../../lib/api'
import {
  formatDateTime,
  formatRelativeTime,
  toDatetimeLocalValue,
} from '../../lib/format'
import { useToast } from '../../contexts/ToastContext'
import { Modal } from '../Modal'
import { Avatar } from '../Avatar'
import { UnsavedChangesDialog } from '../UnsavedChangesDialog'

interface CardDetailModalProps {
  cardId: number | null
  board: BoardDetail
  canEditCards: boolean
  isOwner: boolean
  onClose: () => void
  onBoardChanged: () => Promise<void>
  onOpenBoardSettings: () => void
}

function describeActivity(act: CardActivity): string {
  const actor = act.user ? act.user.display_name || act.user.username : 'System'
  const target = act.target_user
    ? act.target_user.display_name || act.target_user.username
    : 'someone'

  switch (act.action_type) {
    case 'created':
      return `${actor} created${
        act.destination_column ? ` in ${act.destination_column.title}` : ''
      }`
    case 'updated':
      return `${actor} edited task`
    case 'moved':
      return `${actor} moved ${act.source_column?.title ?? '—'} → ${
        act.destination_column?.title ?? '—'
      }`
    case 'assigned':
      return `${actor} assigned ${target}`
    case 'nudged':
      return `${actor} nudged ${target}`
    default:
      return `${actor} updated task`
  }
}

export function CardDetailModal({
  cardId,
  board,
  canEditCards,
  isOwner,
  onClose,
  onBoardChanged,
  onOpenBoardSettings,
}: CardDetailModalProps) {
  const { toast } = useToast()

  const [card, setCard] = useState<CardDetail | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<CardPriority>('medium')
  const [columnId, setColumnId] = useState<number>(0)
  const [dueDate, setDueDate] = useState('')
  const [assigneeIds, setAssigneeIds] = useState<number[]>([])
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [showUnsaved, setShowUnsaved] = useState(false)

  const [newSubtaskTitle, setNewSubtaskTitle] = useState('')
  const [addingSubtask, setAddingSubtask] = useState(false)

  const [nudgePickerOpen, setNudgePickerOpen] = useState(false)
  const [nudgeTargetIds, setNudgeTargetIds] = useState<number[]>([])
  const [sendingNudge, setSendingNudge] = useState(false)
  const [nudgeFeedback, setNudgeFeedback] = useState<{
    tone: 'success' | 'error'
    text: string
  } | null>(null)

  const fetchCard = useCallback(async (id: number) => {
    setLoading(true)
    setLoadError(null)
    try {
      const data = await cardsApi.get(id)
      setCard(data)
      setTitle(data.title)
      setDescription(data.description || '')
      setPriority(data.priority)
      setColumnId(data.column_id)
      setDueDate(toDatetimeLocalValue(data.due_date))
      const currentAssignees = data.assignees.map((u) => u.id)
      setAssigneeIds(currentAssignees)
      setNudgeTargetIds(currentAssignees)
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Failed to load task.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (cardId !== null) {
      setNudgePickerOpen(false)
      setNudgeFeedback(null)
      setShowUnsaved(false)
      void fetchCard(cardId)
    } else {
      setCard(null)
      setShowUnsaved(false)
    }
  }, [cardId, fetchCard])

  const currentColumn = useMemo(
    () => board.columns.find((c) => c.id === (card?.column_id ?? columnId)),
    [board.columns, card?.column_id, columnId]
  )

  const sortedMembers = useMemo(() => {
    const assigneeSet = new Set(assigneeIds)
    return [...board.members].sort((a, b) => {
      const aAssigned = assigneeSet.has(a.user.id) ? 0 : 1
      const bAssigned = assigneeSet.has(b.user.id) ? 0 : 1
      if (aAssigned !== bAssigned) return aAssigned - bAssigned
      return (a.user.display_name || a.user.username).localeCompare(
        b.user.display_name || b.user.username
      )
    })
  }, [board.members, assigneeIds])

  const toggleAssignee = (userId: number) => {
    if (!canEditCards) return
    setAssigneeIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    )
  }

  const toggleNudgeTarget = (userId: number) => {
    setNudgeTargetIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    )
  }

  const isDirty = useMemo(() => {
    if (!card || !canEditCards) return false
    const origDue = toDatetimeLocalValue(card.due_date)
    const origAssignees = [...card.assignees.map((u) => u.id)].sort((a, b) => a - b)
    const nextAssignees = [...assigneeIds].sort((a, b) => a - b)
    const assigneesChanged =
      origAssignees.length !== nextAssignees.length ||
      origAssignees.some((id, idx) => id !== nextAssignees[idx])

    return (
      title.trim() !== card.title ||
      description.trim() !== (card.description || '').trim() ||
      priority !== card.priority ||
      columnId !== card.column_id ||
      dueDate !== origDue ||
      assigneesChanged
    )
  }, [card, canEditCards, title, description, priority, columnId, dueDate, assigneeIds])

  const saveCardChanges = async (): Promise<boolean> => {
    if (!card || !canEditCards || !title.trim()) return false
    setSaving(true)
    try {
      await cardsApi.update(card.id, {
        title: title.trim(),
        description: description.trim(),
        priority,
        column_id: columnId,
        due_date: dueDate ? new Date(dueDate).toISOString() : null,
        assignee_ids: assigneeIds,
      })
      await Promise.all([fetchCard(card.id), onBoardChanged()])
      toast('Saved.', 'success')
      return true
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to save.', 'error')
      return false
    } finally {
      setSaving(false)
    }
  }

  const handleSaveCard = async (e: FormEvent) => {
    e.preventDefault()
    await saveCardChanges()
  }

  const handleRequestClose = () => {
    if (showUnsaved) {
      setShowUnsaved(false)
      return
    }
    if (isDirty) {
      setShowUnsaved(true)
      return
    }
    onClose()
  }

  const handleSaveAndClose = async () => {
    const ok = await saveCardChanges()
    if (ok) {
      setShowUnsaved(false)
      onClose()
    }
  }

  const handleDeleteCard = async () => {
    if (!card || !canEditCards) return
    setDeleting(true)
    try {
      await cardsApi.remove(card.id)
      await onBoardChanged()
      toast('Task deleted.', 'info')
      onClose()
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to delete.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  const handleAddSubtask = async (e: FormEvent) => {
    e.preventDefault()
    if (!card || !canEditCards || !newSubtaskTitle.trim()) return
    setAddingSubtask(true)
    try {
      await cardsApi.addSubtask(card.id, { title: newSubtaskTitle.trim() })
      setNewSubtaskTitle('')
      await Promise.all([fetchCard(card.id), onBoardChanged()])
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to add subtask.', 'error')
    } finally {
      setAddingSubtask(false)
    }
  }

  const handleToggleSubtask = async (subtaskId: number, current: boolean) => {
    if (!card || !canEditCards) return
    try {
      await subtasksApi.update(subtaskId, { is_completed: !current })
      await Promise.all([fetchCard(card.id), onBoardChanged()])
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to update subtask.', 'error')
    }
  }

  const handleDeleteSubtask = async (subtaskId: number) => {
    if (!card || !canEditCards) return
    try {
      await subtasksApi.remove(subtaskId)
      await Promise.all([fetchCard(card.id), onBoardChanged()])
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to delete subtask.', 'error')
    }
  }

  const handleOpenNudgePicker = () => {
    setNudgeFeedback(null)
    if (!nudgePickerOpen && card) {
      const current = card.assignees.map((u) => u.id)
      setNudgeTargetIds(current.length > 0 ? current : [])
    }
    setNudgePickerOpen((v) => !v)
  }

  const handleSendNudge = async () => {
    if (!card || nudgeTargetIds.length === 0) return
    setSendingNudge(true)
    setNudgeFeedback(null)
    try {
      const res = await cardsApi.nudge(card.id, nudgeTargetIds)
      setNudgeFeedback({ tone: 'success', text: res.detail || 'Reminder sent!' })
      toast('Nudge sent!', 'success')
      setNudgePickerOpen(false)
      await fetchCard(card.id)
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to send nudge.'
      setNudgeFeedback({ tone: 'error', text: msg })
      toast(msg, 'error')
    } finally {
      setSendingNudge(false)
    }
  }

  const completedSubtasks = card?.subtasks.filter((s) => s.is_completed).length ?? 0
  const totalSubtasks = card?.subtasks.length ?? 0
  const subtaskPercent = totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0
  const hasWebhook = Boolean(board.discord_webhook_url)
  const isDone = Boolean(currentColumn?.is_done_column)

  return (
    <>
      <Modal
        open={cardId !== null}
        onClose={handleRequestClose}
        size="xl"
      title={card ? card.title : 'Task'}
      subtitle={currentColumn ? currentColumn.title : undefined}
      headerRight={
        card && canEditCards ? (
          <button
            type="button"
            onClick={handleOpenNudgePicker}
            disabled={isDone}
            title={isDone ? 'Task is already Done' : 'Nudge in Discord'}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff8502] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#ff9829] disabled:opacity-45 transition-colors cursor-pointer"
          >
            <BellRing className="h-3.5 w-3.5" />
            <span>Nudge</span>
          </button>
        ) : undefined
      }
    >
      {loading && !card ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-[#ff8502]" />
        </div>
      ) : loadError ? (
        <div className="py-10 text-center text-sm text-red-500">{loadError}</div>
      ) : card ? (
        <div className="space-y-6">
          {/* Nudge recipient picker */}
          {nudgePickerOpen && canEditCards && (
            <div className="animate-fade-in rounded-2xl border border-[#ff8502]/40 bg-[#ff8502]/[0.06] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <BellRing className="h-4 w-4 text-[#ff8502]" />
                  Who to nudge?
                </h3>

                <div className="flex items-center gap-1.5 text-[11px]">
                  {card.assignees.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setNudgeTargetIds(card.assignees.map((u) => u.id))}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      Assignees
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setNudgeTargetIds(board.members.map((m) => m.user.id))}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Everyone
                  </button>
                  <button
                    type="button"
                    onClick={() => setNudgeTargetIds([])}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {!hasWebhook && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#ddb207]/40 bg-[#ddb207]/12 px-3.5 py-2.5 text-xs text-[#9e7d00] dark:text-[#f0c929]">
                  <span>Add a Discord Webhook in Board Settings first.</span>
                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose()
                        onOpenBoardSettings()
                      }}
                      className="font-semibold underline cursor-pointer"
                    >
                      Board Settings
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {sortedMembers.map((member) => {
                  const selected = nudgeTargetIds.includes(member.user.id)
                  const isAssigned = card.assignees.some((a) => a.id === member.user.id)
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => toggleNudgeTarget(member.user.id)}
                      className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#ff8502] bg-[var(--bg-surface)] ring-1 ring-[#ff8502]/30'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar user={member.user} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                            {member.user.display_name || member.user.username}
                          </div>
                          <div className="text-[10px] text-[var(--text-muted)] truncate">
                            @{member.user.username}
                            {isAssigned ? ' · Assignee' : ''}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          selected
                            ? 'border-[#ff8502] bg-[#ff8502] text-white'
                            : 'border-[var(--border-strong)]'
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-xs text-[var(--text-secondary)]">
                  {nudgeTargetIds.length} selected
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setNudgePickerOpen(false)}
                    className="rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={sendingNudge || nudgeTargetIds.length === 0 || !hasWebhook}
                    onClick={() => void handleSendNudge()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff8502] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff9829] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {sendingNudge ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>Send</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {nudgeFeedback && (
            <div
              className={`rounded-2xl border px-4 py-3 text-xs font-medium ${
                nudgeFeedback.tone === 'success'
                  ? 'border-[#ff8502]/30 bg-[#ff8502]/10 text-[#d66e00] dark:text-[#ffa23b]'
                  : 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400'
              }`}
            >
              {nudgeFeedback.text}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-6">
              <form id="card-edit-form" onSubmit={handleSaveCard} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!canEditCards}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] disabled:opacity-70 focus:border-[#ff8502] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Notes
                  </label>
                  <textarea
                    rows={4}
                    disabled={!canEditCards}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Add details..."
                    className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] disabled:opacity-70 focus:border-[#ff8502] focus:outline-none resize-y"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)]">
                      Column
                    </label>
                    <select
                      disabled={!canEditCards}
                      value={columnId}
                      onChange={(e) => setColumnId(Number(e.target.value))}
                      className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] disabled:opacity-70 focus:border-[#ff8502] focus:outline-none"
                    >
                      {board.columns.map((col) => (
                        <option key={col.id} value={col.id}>
                          {col.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)]">
                      Priority
                    </label>
                    <select
                      disabled={!canEditCards}
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as CardPriority)}
                      className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] disabled:opacity-70 focus:border-[#ff8502] focus:outline-none"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)]">
                      Due
                    </label>
                    <input
                      type="datetime-local"
                      disabled={!canEditCards}
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] disabled:opacity-70 focus:border-[#ff8502] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                    <Users className="h-3.5 w-3.5" />
                    Assignees
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {board.members.map((m) => {
                      const active = assigneeIds.includes(m.user.id)
                      return (
                        <button
                          key={m.id}
                          type="button"
                          disabled={!canEditCards}
                          onClick={() => toggleAssignee(m.user.id)}
                          className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                            active
                              ? 'border-[#ff8502] bg-[#ff8502]/12 text-[var(--text-primary)]'
                              : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                          } ${canEditCards ? 'cursor-pointer' : 'cursor-default'}`}
                        >
                          <Avatar user={m.user} size="xs" />
                          <span>{m.user.display_name || m.user.username}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {canEditCards && (
                  <div className="flex items-center justify-between gap-2 pt-2">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => void handleDeleteCard()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/25 bg-red-500/[0.06] px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/15 transition-colors cursor-pointer"
                    >
                      {deleting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      Delete
                    </button>

                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff8502] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff9829] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {saving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      Save
                    </button>
                  </div>
                )}
              </form>

              {/* Subtasks */}
              <div className="border-t border-[var(--border-subtle)] pt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                    <CheckSquare className="h-4 w-4 text-[#ff8502]" />
                    Subtasks
                  </h3>
                  {totalSubtasks > 0 && (
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      {completedSubtasks}/{totalSubtasks}
                    </span>
                  )}
                </div>

                {totalSubtasks > 0 && (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/[0.08]">
                    <div
                      className="brand-gradient h-full rounded-full transition-all duration-300"
                      style={{ width: `${subtaskPercent}%` }}
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  {card.subtasks.map((st) => (
                    <div
                      key={st.id}
                      className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-black/[0.015] dark:bg-white/[0.02] px-3 py-2"
                    >
                      <button
                        type="button"
                        disabled={!canEditCards}
                        onClick={() => void handleToggleSubtask(st.id, st.is_completed)}
                        className={`flex flex-1 items-center gap-2.5 text-left text-sm ${
                          canEditCards ? 'cursor-pointer' : 'cursor-default'
                        }`}
                      >
                        {st.is_completed ? (
                          <CheckSquare className="h-4 w-4 shrink-0 text-[#ff8502]" />
                        ) : (
                          <Square className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                        )}
                        <span
                          className={
                            st.is_completed
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--text-primary)]'
                          }
                        >
                          {st.title}
                        </span>
                      </button>
                      {canEditCards && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteSubtask(st.id)}
                          className="rounded-lg p-1 text-[var(--text-muted)] opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all cursor-pointer"
                          aria-label="Delete subtask"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {canEditCards && (
                  <form onSubmit={handleAddSubtask} className="flex gap-2">
                    <input
                      type="text"
                      value={newSubtaskTitle}
                      onChange={(e) => setNewSubtaskTitle(e.target.value)}
                      placeholder="Add step..."
                      className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={addingSubtask || !newSubtaskTitle.trim()}
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[#ff8502] hover:text-[#ff8502] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {addingSubtask ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Plus className="h-3.5 w-3.5" />
                      )}
                      Add
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* Right Sidebar: Activity */}
            <aside className="lg:col-span-5 space-y-5 border-t lg:border-t-0 lg:border-l border-[var(--border-subtle)] pt-5 lg:pt-0 lg:pl-6">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)] inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    Updated
                  </span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {formatDateTime(card.updated_at)}
                  </span>
                </div>
                {card.last_nudged_at && (
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-muted)] inline-flex items-center gap-1.5">
                      <BellRing className="h-3.5 w-3.5 text-[#ff8502]" />
                      Last nudged
                    </span>
                    <span className="font-medium text-[var(--text-primary)]">
                      {formatRelativeTime(card.last_nudged_at)}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#ff8502]" />
                  Activity
                </h3>

                <div className="max-h-[320px] space-y-2 overflow-y-auto pr-1">
                  {card.activities.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">No activity yet.</p>
                  ) : (
                    card.activities.map((act) => (
                      <div
                        key={act.id}
                        className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-black/[0.015] dark:bg-white/[0.02] p-2.5 text-xs"
                      >
                        {act.user ? (
                          <Avatar user={act.user} size="xs" />
                        ) : (
                          <span className="h-6 w-6 rounded-full bg-[#ff8502]/15 text-[#ff8502] flex items-center justify-center text-[10px] font-bold">
                            N
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-[var(--text-primary)] leading-snug">
                            {describeActivity(act)}
                          </p>
                          <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                            {formatRelativeTime(act.created_at)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </aside>
          </div>
        </div>
      ) : null}
      </Modal>
      <UnsavedChangesDialog
        open={showUnsaved}
        saving={saving}
        onSaveAndClose={() => void handleSaveAndClose()}
        onDiscard={() => {
          setShowUnsaved(false)
          onClose()
        }}
        onCancel={() => setShowUnsaved(false)}
      />
    </>
  )
}
