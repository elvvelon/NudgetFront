import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Loader2,
  Plus,
  Settings2,
  Trash2,
} from 'lucide-react'
import type { CardPriority, ColumnWithCards } from '../../types/api'
import { columnsApi, ApiError } from '../../lib/api'
import {
  formatShortDate,
  isCardStale,
  isOverdue,
  PRIORITY_META,
} from '../../lib/format'
import { useToast } from '../../contexts/ToastContext'
import { Modal } from '../Modal'
import { Avatar } from '../Avatar'
import { UnsavedChangesDialog } from '../UnsavedChangesDialog'

interface ColumnFullscreenModalProps {
  column: ColumnWithCards | null
  allColumns: ColumnWithCards[]
  isOwner: boolean
  canEditCards: boolean
  onClose: () => void
  onBoardChanged: () => Promise<void>
  onSelectCard: (cardId: number) => void
}

export function ColumnFullscreenModal({
  column,
  allColumns,
  isOwner,
  canEditCards,
  onClose,
  onBoardChanged,
  onSelectCard,
}: ColumnFullscreenModalProps) {
  const { toast } = useToast()

  const [title, setTitle] = useState('')
  const [stagnationDays, setStagnationDays] = useState(3)
  const [isDoneColumn, setIsDoneColumn] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [showUnsaved, setShowUnsaved] = useState(false)

  const [priorityFilter, setPriorityFilter] = useState<'all' | CardPriority>('all')
  const [newCardTitle, setNewCardTitle] = useState('')
  const [newCardPriority, setNewCardPriority] = useState<CardPriority>('medium')
  const [creatingCard, setCreatingCard] = useState(false)

  useEffect(() => {
    if (!column) return
    setTitle(column.title)
    setStagnationDays(column.stagnation_days)
    setIsDoneColumn(column.is_done_column)
    setConfirmDelete(false)
    setShowUnsaved(false)
    setPriorityFilter('all')
    setNewCardTitle('')
    setNewCardPriority('medium')
  }, [column])

  const sortedColumns = useMemo(
    () => [...allColumns].sort((a, b) => a.position - b.position),
    [allColumns]
  )
  const columnIndex = column ? sortedColumns.findIndex((c) => c.id === column.id) : -1

  const filteredCards = useMemo(() => {
    if (!column) return []
    return [...column.cards]
      .sort((a, b) => a.position - b.position)
      .filter((card) => priorityFilter === 'all' || card.priority === priorityFilter)
  }, [column, priorityFilter])

  if (!column) return null

  const isDirty =
    isOwner &&
    (title.trim() !== column.title ||
      Number(stagnationDays) !== column.stagnation_days ||
      isDoneColumn !== column.is_done_column)

  const saveSettings = async (): Promise<boolean> => {
    if (!isOwner || !title.trim()) return false
    setSaving(true)
    try {
      await columnsApi.update(column.id, {
        title: title.trim(),
        stagnation_days: Math.max(1, Number(stagnationDays) || 1),
        is_done_column: isDoneColumn,
      })
      await onBoardChanged()
      toast('Column saved.', 'success')
      return true
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to update column.', 'error')
      return false
    } finally {
      setSaving(false)
    }
  }

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault()
    await saveSettings()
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
    const ok = await saveSettings()
    if (ok) {
      setShowUnsaved(false)
      onClose()
    }
  }

  const handleShiftPosition = async (direction: -1 | 1) => {
    if (!isOwner) return
    const swapIndex = columnIndex + direction
    if (swapIndex < 0 || swapIndex >= sortedColumns.length) return
    const neighbor = sortedColumns[swapIndex]
    setSaving(true)
    try {
      await Promise.all([
        columnsApi.update(column.id, { position: neighbor.position }),
        columnsApi.update(neighbor.id, { position: column.position }),
      ])
      await onBoardChanged()
      toast('Order updated.', 'success')
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to reorder.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteColumn = async () => {
    if (!isOwner) return
    setDeleting(true)
    try {
      await columnsApi.remove(column.id)
      await onBoardChanged()
      toast(`Column "${column.title}" deleted.`, 'info')
      onClose()
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to delete column.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  const handleCreateCard = async (e: FormEvent) => {
    e.preventDefault()
    if (!canEditCards || !newCardTitle.trim()) return
    setCreatingCard(true)
    try {
      await columnsApi.createCard(column.id, {
        title: newCardTitle.trim(),
        priority: newCardPriority,
      })
      setNewCardTitle('')
      await onBoardChanged()
      toast('Task added.', 'success')
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to create task.', 'error')
    } finally {
      setCreatingCard(false)
    }
  }

  return (
    <>
      <Modal
        open={Boolean(column)}
        onClose={handleRequestClose}
        size="fullscreen"
        title={column.title}
        subtitle={`${column.cards.length} ${column.cards.length === 1 ? 'task' : 'tasks'}`}
      >
      <div className="grid h-full grid-cols-1 lg:grid-cols-12">
        {/* Left: Column Settings */}
        <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] bg-[var(--bg-panel)] p-6 space-y-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#ff8502]">
            <Settings2 className="h-4 w-4" />
            <span>Settings</span>
          </div>

          {isOwner ? (
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[#ff8502] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Idle reminder (days)
                </label>
                <input
                  type="number"
                  min={1}
                  max={90}
                  disabled={isDoneColumn}
                  value={stagnationDays}
                  onChange={(e) => setStagnationDays(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] disabled:opacity-50 focus:border-[#ff8502] focus:outline-none"
                />
              </div>

              <label className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 cursor-pointer">
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  Done column
                </span>
                <input
                  type="checkbox"
                  checked={isDoneColumn}
                  onChange={(e) => setIsDoneColumn(e.target.checked)}
                  className="h-4 w-4 accent-[#ff8502] cursor-pointer"
                />
              </label>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">Position</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {columnIndex + 1} / {sortedColumns.length}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={saving || columnIndex <= 0}
                    onClick={() => void handleShiftPosition(-1)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[#ff8502] disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Left
                  </button>
                  <button
                    type="button"
                    disabled={saving || columnIndex === sortedColumns.length - 1}
                    onClick={() => void handleShiftPosition(1)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[#ff8502] disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    Right
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#ff8502] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#ff9829] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                Save
              </button>

              <div className="border-t border-[var(--border-subtle)] pt-4">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/25 bg-red-500/[0.06] py-2.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/15 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Column
                  </button>
                ) : (
                  <div className="rounded-2xl border border-red-500/35 bg-red-500/10 p-3.5 space-y-2.5">
                    <p className="text-xs text-red-600 dark:text-red-300">
                      Delete <strong>{column.title}</strong> and its tasks?
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => void handleDeleteColumn()}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-red-600 py-1.5 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer"
                      >
                        {deleting && <Loader2 className="h-3 w-3 animate-spin" />}
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </form>
          ) : (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Type</span>
                <span className="font-medium text-[var(--text-primary)]">
                  {column.is_done_column ? 'Done' : 'Active'}
                </span>
              </div>
              {!column.is_done_column && (
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Idle reminder</span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {column.stagnation_days}d
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Position</span>
                <span className="font-medium text-[var(--text-primary)]">
                  {columnIndex + 1} / {sortedColumns.length}
                </span>
              </div>
            </div>
          )}
        </aside>

        {/* Right: Tasks */}
        <div className="lg:col-span-8 xl:col-span-9 p-6 space-y-6 overflow-y-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {column.is_done_column ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              ) : (
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff8502]" />
              )}
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Tasks
              </h3>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-1">
              {(['all', 'critical', 'high', 'medium', 'low'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriorityFilter(p)}
                  className={`rounded-xl px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    priorityFilter === p
                      ? 'bg-[#ff8502] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {canEditCards && (
            <form
              onSubmit={handleCreateCard}
              className="flex flex-col sm:flex-row gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-3"
            >
              <input
                type="text"
                value={newCardTitle}
                onChange={(e) => setNewCardTitle(e.target.value)}
                placeholder="New task..."
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none"
              />
              <select
                value={newCardPriority}
                onChange={(e) => setNewCardPriority(e.target.value as CardPriority)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[#ff8502] focus:outline-none"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
              <button
                type="submit"
                disabled={creatingCard || !newCardTitle.trim()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#ff8502] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff9829] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {creatingCard ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                Add
              </button>
            </form>
          )}

          {filteredCards.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] py-16 text-center text-sm text-[var(--text-muted)]">
              No tasks here.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {filteredCards.map((card) => {
                const priority = PRIORITY_META[card.priority]
                const stale = isCardStale(
                  card.updated_at,
                  column.stagnation_days,
                  column.is_done_column
                )
                const overdue = isOverdue(card.due_date, column.is_done_column)

                return (
                  <article
                    key={card.id}
                    onClick={() => onSelectCard(card.id)}
                    className={`group surface-card flex flex-col justify-between rounded-2xl p-4 cursor-pointer hover:border-[#ff8502]/55 transition-all hover:-translate-y-0.5 ${
                      stale ? 'ring-1 ring-[#ddb207]/45' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${priority.badge}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${priority.dot}`} />
                          {priority.label}
                        </span>
                        {stale && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#ddb207]/15 px-2 py-0.5 text-[11px] font-semibold text-[#b59000] dark:text-[#f0c929]">
                            <Clock className="h-3 w-3" />
                            Idle
                          </span>
                        )}
                      </div>
                      <h4 className="mt-3 font-display text-base font-semibold text-[var(--text-primary)] group-hover:text-[#ff8502] transition-colors">
                        {card.title}
                      </h4>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
                      <div className="flex items-center gap-3">
                        {card.subtasks_total > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <CheckSquare className="h-3.5 w-3.5" />
                            {card.subtasks_done}/{card.subtasks_total}
                          </span>
                        )}
                        {card.due_date && (
                          <span
                            className={`inline-flex items-center gap-1 ${
                              overdue ? 'text-red-500 font-medium' : ''
                            }`}
                          >
                            <Calendar className="h-3.5 w-3.5" />
                            {formatShortDate(card.due_date)}
                          </span>
                        )}
                      </div>

                      {card.assignees.length > 0 && (
                        <div className="flex -space-x-1.5">
                          {card.assignees.slice(0, 4).map((u) => (
                            <Avatar
                              key={u.id}
                              user={u}
                              size="xs"
                              className="ring-2 ring-[var(--bg-surface)]"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </div>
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
