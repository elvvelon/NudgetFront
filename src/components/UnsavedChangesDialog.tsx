import { Check, Loader2 } from 'lucide-react'

interface UnsavedChangesDialogProps {
  open: boolean
  saving?: boolean
  onSaveAndClose: () => void
  onDiscard: () => void
  onCancel: () => void
}

export function UnsavedChangesDialog({
  open,
  saving = false,
  onSaveAndClose,
  onDiscard,
  onCancel,
}: UnsavedChangesDialogProps) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onCancel()
      }}
      role="alertdialog"
      aria-modal="true"
    >
      <div className="animate-fade-in surface-card w-full max-w-sm rounded-3xl p-6 shadow-2xl space-y-5">
        <div className="space-y-1.5">
          <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Unsaved changes
          </h3>
          <p className="text-sm text-[var(--text-secondary)]">
            Save your changes before closing?
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={onSaveAndClose}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#ff8502] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#ff9829] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            <span>Save &amp; Close</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={onDiscard}
            className="w-full rounded-2xl border border-red-500/30 bg-red-500/[0.06] px-4 py-2.5 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/15 disabled:opacity-60 transition-colors cursor-pointer"
          >
            Discard changes
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            className="w-full rounded-2xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            Keep editing
          </button>
        </div>
      </div>
    </div>
  )
}
