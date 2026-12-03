import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, FolderKanban, Loader2, Plus, Search } from 'lucide-react'
import { boardsApi, ApiError } from '../lib/api'
import { formatShortDate, ROLE_META } from '../lib/format'
import type { Board, BoardRole } from '../types/api'
import { useToast } from '../contexts/ToastContext'
import { Modal } from '../components/Modal'
import { DiscordWebhookHint } from '../components/DiscordHints'

export function BoardsPage() {
  const navigate = useNavigate()
  const { toast } = useToast()

  const [boards, setBoards] = useState<Board[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | BoardRole>('all')

  const [createOpen, setCreateOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [webhookUrl, setWebhookUrl] = useState('')
  const [autoNudgeEnabled, setAutoNudgeEnabled] = useState(false)
  const [cooldownHours, setCooldownHours] = useState(24)
  const [maxAutoNudges, setMaxAutoNudges] = useState(3)
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  const loadBoards = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await boardsApi.list()
      setBoards(data)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load boards.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadBoards()
  }, [loadBoards])

  const filteredBoards = useMemo(() => {
    const q = query.trim().toLowerCase()
    return boards.filter((board) => {
      if (roleFilter !== 'all' && board.my_role !== roleFilter) return false
      if (!q) return true
      return (
        board.title.toLowerCase().includes(q) ||
        board.description.toLowerCase().includes(q)
      )
    })
  }, [boards, query, roleFilter])

  const resetForm = () => {
    setTitle('')
    setDescription('')
    setWebhookUrl('')
    setAutoNudgeEnabled(false)
    setCooldownHours(24)
    setMaxAutoNudges(3)
    setCreateError(null)
  }

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    setCreating(true)
    setCreateError(null)
    try {
      const created = await boardsApi.create({
        title: title.trim(),
        description: description.trim(),
        discord_webhook_url: webhookUrl.trim(),
        auto_nudge_enabled: autoNudgeEnabled,
        nudge_cooldown_hours: Number(cooldownHours) || 24,
        max_auto_nudges: Number(maxAutoNudges) || 3,
      })
      toast(`Board "${created.title}" created.`, 'success')
      setCreateOpen(false)
      resetForm()
      navigate(`/boards/${created.id}`)
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : 'Could not create board.')
    } finally {
      setCreating(false)
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]">
          Boards
        </h1>

        <button
          type="button"
          onClick={() => {
            resetForm()
            setCreateOpen(true)
          }}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#ff8502] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ff9829] transition-colors shadow-sm cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Board</span>
        </button>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search..."
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-10 pr-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none transition-colors"
          />
        </div>

        <div className="inline-flex items-center gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 self-start">
          {(['all', 'owner', 'member', 'viewer'] as const).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setRoleFilter(role)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                roleFilter === role
                  ? 'bg-[#ff8502] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {role}
            </button>
          ))}
        </div>
      </div>

      {/* Boards grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="surface-card h-44 animate-pulse rounded-[26px] p-6" />
          ))}
        </div>
      ) : error ? (
        <div className="surface-card rounded-[26px] p-8 text-center">
          <p className="text-sm text-red-500">{error}</p>
          <button
            type="button"
            onClick={() => void loadBoards()}
            className="mt-4 rounded-xl border border-[var(--border-strong)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[#ff8502] transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : filteredBoards.length === 0 ? (
        <div className="surface-card rounded-[28px] p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ff8502]/12 text-[#ff8502]">
            <FolderKanban className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold text-[var(--text-primary)]">
            {boards.length === 0 ? 'No boards yet' : 'Nothing found'}
          </h2>
          {boards.length === 0 && (
            <button
              type="button"
              onClick={() => {
                resetForm()
                setCreateOpen(true)
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#ff8502] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ff9829] transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              New Board
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBoards.map((board) => {
            const roleMeta = ROLE_META[board.my_role]
            return (
              <Link
                key={board.id}
                to={`/boards/${board.id}`}
                className="group surface-card flex flex-col justify-between rounded-[26px] p-6 hover:border-[#ff8502]/55 transition-all hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${roleMeta.badge}`}
                    >
                      {roleMeta.label}
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-black/[0.03] dark:bg-white/[0.04] text-[var(--text-secondary)] group-hover:border-[#ff8502] group-hover:bg-[#ff8502] group-hover:text-white transition-colors">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>

                  <h2 className="mt-4 font-display text-xl font-semibold text-[var(--text-primary)] line-clamp-1">
                    {board.title}
                  </h2>
                  {board.description && (
                    <p className="mt-1.5 text-sm text-[var(--text-secondary)] line-clamp-2">
                      {board.description}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-end border-t border-[var(--border-subtle)] pt-3.5 text-xs text-[var(--text-muted)]">
                  <span>{formatShortDate(board.created_at)}</span>
                </div>
              </Link>
            )
          })}
        </div>
      )}

      {/* Create Board Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Board"
        size="lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {createError && (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {createError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Title <span className="text-[#ff8502]">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Project name"
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional note"
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none transition-colors resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Discord Webhook URL <span className="text-[var(--text-muted)]">(optional)</span>
            </label>
            <input
              type="url"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://discord.com/api/webhooks/..."
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none transition-colors"
            />
            <DiscordWebhookHint />
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.02] p-4 space-y-3">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm font-medium text-[var(--text-primary)]">
                Auto-reminders
              </span>
              <input
                type="checkbox"
                checked={autoNudgeEnabled}
                onChange={(e) => setAutoNudgeEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#ff8502] rounded cursor-pointer"
              />
            </label>

            {autoNudgeEnabled && (
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)]">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)]">
                    Cooldown (hours)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={168}
                    value={cooldownHours}
                    onChange={(e) => setCooldownHours(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#ff8502] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)]">
                    Max reminders
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={maxAutoNudges}
                    onChange={(e) => setMaxAutoNudges(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#ff8502] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 rounded-xl bg-[#ff8502] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ff9829] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {creating && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Create</span>
            </button>
          </div>
        </form>
      </Modal>
    </main>
  )
}
