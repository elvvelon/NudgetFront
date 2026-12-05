import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2, Plus, Settings, Sparkles, Users } from 'lucide-react'
import type { BoardDetail, CardOnBoard } from '../types/api'
import { boardsApi, cardsApi, columnsApi, ApiError } from '../lib/api'
import { ROLE_META } from '../lib/format'
import { useToast } from '../contexts/ToastContext'
import { Avatar } from '../components/Avatar'
import { KanbanColumn } from '../components/board/KanbanColumn'
import { ColumnFullscreenModal } from '../components/board/ColumnFullscreenModal'
import { CardDetailModal } from '../components/board/CardDetailModal'
import { BoardSettingsModal } from '../components/board/BoardSettingsModal'
import { BoardMembersModal } from '../components/board/BoardMembersModal'
import { BoardAIModal } from '../components/board/BoardAIModal'

export function BoardPage() {
  const { boardId } = useParams<{ boardId: string }>()
  const { toast } = useToast()

  const numericId = Number(boardId)

  const [board, setBoard] = useState<BoardDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [expandedColumnId, setExpandedColumnId] = useState<number | null>(null)
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null)

  const [settingsOpen, setSettingsOpen] = useState(false)
  const [membersOpen, setMembersOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)

  const [addingColumn, setAddingColumn] = useState(false)
  const [newColumnTitle, setNewColumnTitle] = useState('')
  const [creatingColumn, setCreatingColumn] = useState(false)

  const fetchBoard = useCallback(
    async (silent = false) => {
      if (!Number.isFinite(numericId) || numericId <= 0) {
        setError('Invalid board.')
        setLoading(false)
        return
      }
      if (!silent) setLoading(true)
      setError(null)
      try {
        const data = await boardsApi.get(numericId)
        setBoard(data)
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.status === 404
              ? 'Board not found.'
              : err.message
            : 'Failed to load board.'
        )
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [numericId]
  )

  useEffect(() => {
    void fetchBoard(false)
  }, [fetchBoard])

  const sortedColumns = useMemo(
    () => (board ? [...board.columns].sort((a, b) => a.position - b.position) : []),
    [board]
  )

  const expandedColumn = useMemo(
    () => sortedColumns.find((c) => c.id === expandedColumnId) ?? null,
    [sortedColumns, expandedColumnId]
  )

  const isOwner = board?.my_role === 'owner'
  const canEditCards = board?.my_role === 'owner' || board?.my_role === 'member'

  const handleQuickCreateCard = async (columnId: number, title: string) => {
    try {
      await columnsApi.createCard(columnId, { title })
      await fetchBoard(true)
      toast('Task added.', 'success')
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to create task.', 'error')
      throw err
    }
  }

  const handleDropCard = async (
    cardId: number,
    sourceColumnId: number,
    targetColumnId: number,
    rawTargetIndex: number
  ) => {
    if (!board) return
    const sourceCol = board.columns.find((c) => c.id === sourceColumnId)
    const targetCol = board.columns.find((c) => c.id === targetColumnId)
    if (!sourceCol || !targetCol) return

    const sourceSorted = [...sourceCol.cards].sort((a, b) => a.position - b.position)
    const oldIndex = sourceSorted.findIndex((c) => c.id === cardId)
    if (oldIndex === -1) return

    const draggedCard = sourceSorted[oldIndex]
    const updates: Promise<unknown>[] = []

    if (sourceColumnId === targetColumnId) {
      const insertIndex = rawTargetIndex > oldIndex ? rawTargetIndex - 1 : rawTargetIndex
      const clamped = Math.max(0, Math.min(insertIndex, sourceSorted.length - 1))
      if (clamped === oldIndex) return

      const reordered = [...sourceSorted]
      reordered.splice(oldIndex, 1)
      reordered.splice(clamped, 0, draggedCard)

      const updatedCards: CardOnBoard[] = reordered.map((c, idx) => ({
        ...c,
        position: idx,
      }))

      // Optimistic local state update
      setBoard((prev) =>
        prev
          ? {
              ...prev,
              columns: prev.columns.map((col) =>
                col.id === targetColumnId ? { ...col, cards: updatedCards } : col
              ),
            }
          : prev
      )

      for (let idx = 0; idx < reordered.length; idx++) {
        if (reordered[idx].position !== idx) {
          updates.push(cardsApi.update(reordered[idx].id, { position: idx }))
        }
      }
    } else {
      const targetSorted = [...targetCol.cards].sort((a, b) => a.position - b.position)
      const nextSource = sourceSorted.filter((c) => c.id !== cardId)
      const clamped = Math.max(0, Math.min(rawTargetIndex, targetSorted.length))
      const nextTarget = [...targetSorted]
      nextTarget.splice(clamped, 0, draggedCard)

      const updatedSource: CardOnBoard[] = nextSource.map((c, idx) => ({
        ...c,
        position: idx,
      }))
      const updatedTarget: CardOnBoard[] = nextTarget.map((c, idx) => ({
        ...c,
        position: idx,
      }))

      // Optimistic local state update
      setBoard((prev) =>
        prev
          ? {
              ...prev,
              columns: prev.columns.map((col) => {
                if (col.id === sourceColumnId) return { ...col, cards: updatedSource }
                if (col.id === targetColumnId) return { ...col, cards: updatedTarget }
                return col
              }),
            }
          : prev
      )

      updates.push(
        cardsApi.update(cardId, { column_id: targetColumnId, position: clamped })
      )
      for (let idx = 0; idx < nextTarget.length; idx++) {
        const c = nextTarget[idx]
        if (c.id !== cardId && c.position !== idx) {
          updates.push(cardsApi.update(c.id, { position: idx }))
        }
      }
      for (let idx = 0; idx < nextSource.length; idx++) {
        const c = nextSource[idx]
        if (c.position !== idx) {
          updates.push(cardsApi.update(c.id, { position: idx }))
        }
      }
    }

    try {
      await Promise.all(updates)
      await fetchBoard(true)
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to reorder task.', 'error')
      await fetchBoard(true)
    }
  }

  const handleCreateColumn = async (e: FormEvent) => {
    e.preventDefault()
    if (!board || !isOwner || !newColumnTitle.trim()) return
    setCreatingColumn(true)
    try {
      await boardsApi.addColumn(board.id, { title: newColumnTitle.trim() })
      setNewColumnTitle('')
      setAddingColumn(false)
      await fetchBoard(true)
      toast('Column added.', 'success')
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to add column.', 'error')
    } finally {
      setCreatingColumn(false)
    }
  }

  if (loading) {
    return (
      <main className="mx-auto flex w-full max-w-6xl items-center justify-center px-4 py-28">
        <Loader2 className="h-7 w-7 animate-spin text-[#ff8502]" />
      </main>
    )
  }

  if (error || !board) {
    return (
      <main className="mx-auto w-full max-w-md px-4 py-20">
        <div className="surface-card rounded-[28px] p-10 text-center space-y-4">
          <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            {error || 'Board unavailable'}
          </h1>
          <Link
            to="/boards"
            className="inline-flex items-center gap-2 rounded-2xl bg-[#ff8502] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ff9829] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Boards
          </Link>
        </div>
      </main>
    )
  }

  const roleMeta = ROLE_META[board.my_role]

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col px-4 pt-6 sm:pt-8 pb-10 space-y-6">
      {/* Clean Board Header */}
      <div className="surface-card flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-[26px] px-5 py-4 sm:px-6">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2.5">
            <Link
              to="/boards"
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Boards
            </Link>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${roleMeta.badge}`}
            >
              {roleMeta.label}
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] truncate">
            {board.title}
          </h1>
          {board.description && (
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl">
              {board.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {canEditCards && (
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="brand-gradient inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Nudget AI</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMembersOpen(true)}
            className="inline-flex items-center gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2 hover:border-[#ff8502]/50 transition-colors cursor-pointer"
          >
            <div className="flex -space-x-1.5">
              {board.members.slice(0, 4).map((m) => (
                <Avatar
                  key={m.id}
                  user={m.user}
                  size="xs"
                  className="ring-2 ring-[var(--bg-surface)]"
                />
              ))}
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-primary)]">
              <Users className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              {board.members.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[#ff8502]/50 transition-colors cursor-pointer"
          >
            <Settings className="h-3.5 w-3.5 text-[#ff8502]" />
            <span>Settings</span>
          </button>
        </div>
      </div>

      {/* Horizontal Kanban Columns */}
      <div className="flex items-start gap-4 overflow-x-auto pb-4">
        {sortedColumns.map((column) => (
          <KanbanColumn
            key={column.id}
            column={column}
            canEditCards={canEditCards}
            onExpandColumn={(colId) => setExpandedColumnId(colId)}
            onSelectCard={(cardId) => setSelectedCardId(cardId)}
            onQuickCreateCard={handleQuickCreateCard}
            onDropCard={handleDropCard}
          />
        ))}

        {isOwner && (
          <div className="w-[290px] shrink-0">
            {addingColumn ? (
              <form
                onSubmit={handleCreateColumn}
                className="surface-card rounded-[26px] p-4 space-y-3"
              >
                <input
                  type="text"
                  autoFocus
                  required
                  value={newColumnTitle}
                  onChange={(e) => setNewColumnTitle(e.target.value)}
                  placeholder="Column name..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAddingColumn(false)
                      setNewColumnTitle('')
                    }}
                    className="rounded-xl px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingColumn || !newColumnTitle.trim()}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#ff8502] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#ff9829] disabled:opacity-60 cursor-pointer"
                  >
                    {creatingColumn && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Add
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setAddingColumn(true)}
                className="flex w-full items-center justify-center gap-2 rounded-[26px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-panel)]/50 px-5 py-4 text-sm font-medium text-[var(--text-secondary)] hover:border-[#ff8502] hover:text-[#ff8502] transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add Column
              </button>
            )}
          </div>
        )}
      </div>

      <ColumnFullscreenModal
        column={expandedColumn}
        allColumns={sortedColumns}
        isOwner={isOwner}
        canEditCards={canEditCards}
        onClose={() => setExpandedColumnId(null)}
        onBoardChanged={() => fetchBoard(true)}
        onSelectCard={(cardId) => setSelectedCardId(cardId)}
      />

      <CardDetailModal
        cardId={selectedCardId}
        board={board}
        canEditCards={canEditCards}
        isOwner={isOwner}
        onClose={() => setSelectedCardId(null)}
        onBoardChanged={() => fetchBoard(true)}
        onOpenBoardSettings={() => setSettingsOpen(true)}
      />

      <BoardSettingsModal
        open={settingsOpen}
        board={board}
        isOwner={isOwner}
        onClose={() => setSettingsOpen(false)}
        onBoardChanged={() => fetchBoard(true)}
      />

      <BoardMembersModal
        open={membersOpen}
        board={board}
        isOwner={isOwner}
        onClose={() => setMembersOpen(false)}
        onBoardChanged={() => fetchBoard(true)}
      />

      {canEditCards && (
        <BoardAIModal
          open={aiOpen}
          board={board}
          onClose={() => setAiOpen(false)}
          onBoardChanged={() => fetchBoard(true)}
        />
      )}
    </main>
  )
}
