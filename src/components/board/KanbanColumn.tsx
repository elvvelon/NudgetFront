import { Fragment, useState, type DragEvent, type FormEvent } from 'react'
import {
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  GripVertical,
  Maximize2,
  Plus,
  Loader2,
} from 'lucide-react'
import type { CardOnBoard, ColumnWithCards } from '../../types/api'
import {
  formatShortDate,
  isCardStale,
  isOverdue,
  PRIORITY_META,
} from '../../lib/format'
import { Avatar } from '../Avatar'

interface KanbanColumnProps {
  column: ColumnWithCards
  canEditCards: boolean
  onExpandColumn: (columnId: number) => void
  onSelectCard: (cardId: number) => void
  onQuickCreateCard: (columnId: number, title: string) => Promise<void>
  onDropCard: (
    cardId: number,
    sourceColumnId: number,
    targetColumnId: number,
    targetIndex: number
  ) => Promise<void>
}

export function KanbanColumn({
  column,
  canEditCards,
  onExpandColumn,
  onSelectCard,
  onQuickCreateCard,
  onDropCard,
}: KanbanColumnProps) {
  const [isDragOver, setIsDragOver] = useState(false)
  const [draggingCardId, setDraggingCardId] = useState<number | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const sortedCards = [...column.cards].sort((a, b) => a.position - b.position)

  const parseDragPayload = (e: DragEvent) => {
    const raw = e.dataTransfer.getData('application/x-nudget-card')
    if (!raw) return null
    try {
      return JSON.parse(raw) as { cardId: number; sourceColumnId: number }
    } catch {
      return null
    }
  }

  const handleDragStart = (e: DragEvent, card: CardOnBoard) => {
    if (!canEditCards) return
    setDraggingCardId(card.id)
    e.dataTransfer.setData(
      'application/x-nudget-card',
      JSON.stringify({ cardId: card.id, sourceColumnId: column.id })
    )
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragEnd = () => {
    setDraggingCardId(null)
    setDropIndex(null)
    setIsDragOver(false)
  }

  const handleCardDragOver = (e: DragEvent<HTMLElement>, index: number) => {
    if (!canEditCards) return
    if (!e.dataTransfer.types.includes('application/x-nudget-card')) return
    e.preventDefault()
    e.stopPropagation()
    e.dataTransfer.dropEffect = 'move'
    const rect = e.currentTarget.getBoundingClientRect()
    const midpoint = rect.top + rect.height / 2
    const nextIdx = e.clientY < midpoint ? index : index + 1
    setIsDragOver(true)
    setDropIndex(nextIdx)
  }

  const handleCardDrop = async (e: DragEvent<HTMLElement>, index: number) => {
    if (!canEditCards) return
    if (!e.dataTransfer.types.includes('application/x-nudget-card')) return
    e.preventDefault()
    e.stopPropagation()
    const rect = e.currentTarget.getBoundingClientRect()
    const midpoint = rect.top + rect.height / 2
    const targetIdx = e.clientY < midpoint ? index : index + 1
    const payload = parseDragPayload(e)
    setIsDragOver(false)
    setDropIndex(null)
    setDraggingCardId(null)
    if (payload) {
      await onDropCard(payload.cardId, payload.sourceColumnId, column.id, targetIdx)
    }
  }

  const handleColumnDragOver = (e: DragEvent<HTMLElement>) => {
    if (!canEditCards) return
    if (!e.dataTransfer.types.includes('application/x-nudget-card')) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setIsDragOver(true)
    setDropIndex(sortedCards.length)
  }

  const handleColumnDragLeave = (e: DragEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDragOver(false)
      setDropIndex(null)
    }
  }

  const handleColumnDrop = async (e: DragEvent<HTMLElement>) => {
    if (!canEditCards) return
    e.preventDefault()
    const payload = parseDragPayload(e)
    const targetIdx = dropIndex ?? sortedCards.length
    setIsDragOver(false)
    setDropIndex(null)
    setDraggingCardId(null)
    if (payload) {
      await onDropCard(payload.cardId, payload.sourceColumnId, column.id, targetIdx)
    }
  }

  const handleQuickAdd = async (e: FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim()) return
    setSubmitting(true)
    try {
      await onQuickCreateCard(column.id, newTitle.trim())
      setNewTitle('')
      setAdding(false)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section
      onDragOver={handleColumnDragOver}
      onDragLeave={handleColumnDragLeave}
      onDrop={handleColumnDrop}
      className={`flex w-[310px] shrink-0 flex-col rounded-[26px] border transition-colors ${
        isDragOver
          ? 'border-[#ff8502] bg-[#ff8502]/[0.05]'
          : 'border-[var(--border-subtle)] bg-[var(--bg-panel)]'
      }`}
    >
      {/* Column Header -> click to expand full-screen */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onExpandColumn(column.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onExpandColumn(column.id)
          }
        }}
        title="Expand column"
        className="group flex items-center justify-between gap-2 rounded-t-[26px] px-4 py-3.5 cursor-pointer hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors"
      >
        <div className="min-w-0 flex items-center gap-2">
          {column.is_done_column ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
          ) : (
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#ff8502]" />
          )}
          <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] truncate">
            {column.title}
          </h3>
          <span className="rounded-full bg-black/[0.06] dark:bg-white/[0.08] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
            {sortedCards.length}
          </span>
        </div>

        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-[var(--text-muted)] group-hover:bg-[#ff8502]/15 group-hover:text-[#ff8502] transition-colors">
          <Maximize2 className="h-3.5 w-3.5" />
        </span>
      </div>

      {/* Cards stack */}
      <div className="flex flex-1 flex-col gap-2.5 px-3 pb-3 max-h-[calc(100vh-270px)] overflow-y-auto">
        {sortedCards.length === 0 && !adding && (
          <button
            type="button"
            onClick={() => onExpandColumn(column.id)}
            className={`rounded-2xl border border-dashed px-4 py-8 text-center text-xs transition-colors cursor-pointer ${
              isDragOver
                ? 'border-[#ff8502] bg-[#ff8502]/10 text-[#ff8502]'
                : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-secondary)]'
            }`}
          >
            {isDragOver ? 'Drop here' : 'Empty column'}
          </button>
        )}

        {sortedCards.map((card, index) => {
          const priority = PRIORITY_META[card.priority]
          const stale = isCardStale(card.updated_at, column.stagnation_days, column.is_done_column)
          const overdue = isOverdue(card.due_date, column.is_done_column)
          const isBeingDragged = draggingCardId === card.id

          return (
            <Fragment key={card.id}>
              {dropIndex === index && (
                <div className="h-1 rounded-full bg-[#ff8502] shadow-[0_0_8px_rgba(255,133,2,0.65)] transition-all" />
              )}

              <article
                draggable={canEditCards}
                onDragStart={(e) => handleDragStart(e, card)}
                onDragEnd={handleDragEnd}
                onDragOver={(e) => handleCardDragOver(e, index)}
                onDrop={(e) => void handleCardDrop(e, index)}
                onClick={() => onSelectCard(card.id)}
                className={`group surface-card rounded-2xl p-3.5 cursor-pointer transition-all hover:border-[#ff8502]/55 ${
                  stale ? 'ring-1 ring-[#ddb207]/45' : ''
                } ${isBeingDragged ? 'opacity-40 scale-[0.98]' : 'hover:-translate-y-0.5'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${priority.badge}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${priority.dot}`} />
                    {priority.label}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {stale && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#ddb207]/15 px-2 py-0.5 text-[10px] font-semibold text-[#b59000] dark:text-[#f0c929]">
                        <Clock className="h-2.5 w-2.5" />
                        Idle
                      </span>
                    )}
                    {canEditCards && (
                      <GripVertical className="h-3.5 w-3.5 text-[var(--text-muted)] opacity-0 group-hover:opacity-65 transition-opacity cursor-grab" />
                    )}
                  </div>
                </div>

                <h4 className="mt-2.5 text-sm font-medium leading-snug text-[var(--text-primary)] group-hover:text-[#ff8502] transition-colors">
                  {card.title}
                </h4>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                    {card.subtasks_total > 0 && (
                      <span
                        className={`inline-flex items-center gap-1 ${
                          card.subtasks_done === card.subtasks_total
                            ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                            : ''
                        }`}
                      >
                        <CheckSquare className="h-3 w-3" />
                        {card.subtasks_done}/{card.subtasks_total}
                      </span>
                    )}

                    {card.due_date && (
                      <span
                        className={`inline-flex items-center gap-1 ${
                          overdue ? 'text-red-500 font-medium' : ''
                        }`}
                      >
                        <Calendar className="h-3 w-3" />
                        {formatShortDate(card.due_date)}
                      </span>
                    )}
                  </div>

                  {card.assignees.length > 0 && (
                    <div className="flex -space-x-1.5">
                      {card.assignees.slice(0, 3).map((assignee) => (
                        <Avatar
                          key={assignee.id}
                          user={assignee}
                          size="xs"
                          className="ring-2 ring-[var(--bg-surface)]"
                        />
                      ))}
                      {card.assignees.length > 3 && (
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/10 dark:bg-white/10 text-[10px] font-medium text-[var(--text-secondary)] ring-2 ring-[var(--bg-surface)]">
                          +{card.assignees.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </article>
            </Fragment>
          )
        })}

        {sortedCards.length > 0 && dropIndex === sortedCards.length && (
          <div className="h-1 rounded-full bg-[#ff8502] shadow-[0_0_8px_rgba(255,133,2,0.65)] transition-all" />
        )}

        {canEditCards && (
          <div className="pt-1">
            {adding ? (
              <form
                onSubmit={handleQuickAdd}
                className="surface-card rounded-2xl p-3 space-y-2.5"
              >
                <input
                  type="text"
                  autoFocus
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Task title..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none"
                />
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAdding(false)
                      setNewTitle('')
                    }}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !newTitle.trim()}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#ff8502] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#ff9829] disabled:opacity-60 cursor-pointer"
                  >
                    {submitting && <Loader2 className="h-3 w-3 animate-spin" />}
                    Add
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--border-subtle)] py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[#ff8502]/50 hover:text-[#ff8502] transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
