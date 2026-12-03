import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Loader2, Trash2 } from 'lucide-react'
import type { BoardDetail } from '../../types/api'
import { boardsApi, ApiError } from '../../lib/api'
import { useToast } from '../../contexts/ToastContext'
import { Modal } from '../Modal'
import { DiscordWebhookHint } from '../DiscordHints'
import { UnsavedChangesDialog } from '../UnsavedChangesDialog'

interface BoardSettingsModalProps {
  open: boolean
  board: BoardDetail
  isOwner: boolean
  onClose: () => void
  onBoardChanged: () => Promise<void>
}

export function BoardSettingsModal({
  open,
  board,
  isOwner,
  onClose,
  onBoardChanged,
}: BoardSettingsModalProps) {
  const { toast } = useToast()
  const navigate = useNavigate()

  const [title, setTitle] = useState(board.title)
  const [description, setDescription] = useState(board.description)
  const [webhookUrl, setWebhookUrl] = useState(board.discord_webhook_url)
  const [autoNudgeEnabled, setAutoNudgeEnabled] = useState(board.auto_nudge_enabled)
  const [cooldownHours, setCooldownHours] = useState(board.nudge_cooldown_hours)
  const [maxAutoNudges, setMaxAutoNudges] = useState(board.max_auto_nudges)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [showUnsaved, setShowUnsaved] = useState(false)

  useEffect(() => {
    if (!open) return
    setTitle(board.title)
    setDescription(board.description)
    setWebhookUrl(board.discord_webhook_url)
    setAutoNudgeEnabled(board.auto_nudge_enabled)
    setCooldownHours(board.nudge_cooldown_hours)
    setMaxAutoNudges(board.max_auto_nudges)
    setConfirmDelete(false)
    setShowUnsaved(false)
  }, [open, board])

  const isDirty =
    isOwner &&
    (title.trim() !== board.title ||
      description.trim() !== (board.description || '').trim() ||
      webhookUrl.trim() !== (board.discord_webhook_url || '').trim() ||
      autoNudgeEnabled !== board.auto_nudge_enabled ||
      Number(cooldownHours) !== board.nudge_cooldown_hours ||
      Number(maxAutoNudges) !== board.max_auto_nudges)

  const saveBoard = async (): Promise<boolean> => {
    if (!isOwner || !title.trim()) return false
    setSaving(true)
    try {
      await boardsApi.update(board.id, {
        title: title.trim(),
        description: description.trim(),
        discord_webhook_url: webhookUrl.trim(),
        auto_nudge_enabled: autoNudgeEnabled,
        nudge_cooldown_hours: Math.max(1, Number(cooldownHours) || 24),
        max_auto_nudges: Math.max(1, Number(maxAutoNudges) || 3),
      })
      await onBoardChanged()
      toast('Saved.', 'success')
      return true
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to save.', 'error')
      return false
    } finally {
      setSaving(false)
    }
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    const ok = await saveBoard()
    if (ok) onClose()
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
    const ok = await saveBoard()
    if (ok) {
      setShowUnsaved(false)
      onClose()
    }
  }

  const handleDeleteBoard = async () => {
    if (!isOwner) return
    setDeleting(true)
    try {
      await boardsApi.remove(board.id)
      toast(`Board "${board.title}" deleted.`, 'info')
      navigate('/boards')
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to delete board.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <Modal open={open} onClose={handleRequestClose} title="Board Settings" size="lg">
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)]">
            Title
          </label>
          <input
            type="text"
            required
            disabled={!isOwner}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-[var(--text-primary)] disabled:opacity-65 focus:border-[#ff8502] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)]">
            Description
          </label>
          <textarea
            rows={2}
            disabled={!isOwner}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-[var(--text-primary)] disabled:opacity-65 focus:border-[#ff8502] focus:outline-none resize-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)]">
            Discord Webhook URL
          </label>
          <input
            type="url"
            disabled={!isOwner}
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            placeholder="https://discord.com/api/webhooks/..."
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] disabled:opacity-65 focus:border-[#ff8502] focus:outline-none"
          />
          {isOwner && <DiscordWebhookHint />}
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.02] p-4 space-y-3">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-sm font-medium text-[var(--text-primary)]">
              Auto-reminders
            </span>
            <input
              type="checkbox"
              disabled={!isOwner}
              checked={autoNudgeEnabled}
              onChange={(e) => setAutoNudgeEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#ff8502]"
            />
          </label>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)]">
            <div>
              <label className="block text-xs text-[var(--text-secondary)]">
                Cooldown (hours)
              </label>
              <input
                type="number"
                min={1}
                max={168}
                disabled={!isOwner}
                value={cooldownHours}
                onChange={(e) => setCooldownHours(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] disabled:opacity-65 focus:border-[#ff8502] focus:outline-none"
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
                disabled={!isOwner}
                value={maxAutoNudges}
                onChange={(e) => setMaxAutoNudges(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] disabled:opacity-65 focus:border-[#ff8502] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {isOwner && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/25 bg-red-500/[0.06] px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/15 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Board
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-red-500 font-medium">Delete permanently?</span>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-xs cursor-pointer"
                >
                  No
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleDeleteBoard()}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer"
                >
                  {deleting && <Loader2 className="h-3 w-3 animate-spin" />}
                  Delete
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff8502] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ff9829] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Save
            </button>
          </div>
        )}
      </form>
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
