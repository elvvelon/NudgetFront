import { useState } from 'react'
import { HelpCircle, ChevronDown, ChevronUp } from 'lucide-react'

interface HintProps {
  defaultOpen?: boolean
}

export function DiscordIdHint({ defaultOpen = false }: HintProps) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div className="mt-1.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#ff8502] hover:text-[#ff9829] transition-colors cursor-pointer"
      >
        <HelpCircle className="h-3.5 w-3.5" />
        <span>Where to find Discord ID?</span>
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {open && (
        <div className="animate-fade-in mt-2 rounded-2xl border border-[#ff8502]/25 bg-[#ff8502]/[0.06] p-3.5 text-xs text-[var(--text-secondary)]">
          <ol className="space-y-1 list-decimal list-inside">
            <li>
              Discord <strong className="text-[var(--text-primary)]">Settings → Advanced</strong> → enable{' '}
              <strong className="text-[var(--text-primary)]">Developer Mode</strong>.
            </li>
            <li>
              Click your profile at the bottom-left → <strong className="text-[var(--text-primary)]">Copy User ID</strong>.
            </li>
          </ol>
        </div>
      )}
    </div>
  )
}

export function DiscordWebhookHint({ defaultOpen = false }: HintProps) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div className="mt-1.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#ff8502] hover:text-[#ff9829] transition-colors cursor-pointer"
      >
        <HelpCircle className="h-3.5 w-3.5" />
        <span>Where to find Discord Webhook?</span>
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {open && (
        <div className="animate-fade-in mt-2 rounded-2xl border border-[#ff8502]/25 bg-[#ff8502]/[0.06] p-3.5 text-xs text-[var(--text-secondary)]">
          <ol className="space-y-1 list-decimal list-inside">
            <li>
              Discord <strong className="text-[var(--text-primary)]">Server Settings → Integrations → Webhooks</strong>.
            </li>
            <li>
              Click <strong className="text-[var(--text-primary)]">New Webhook</strong>, pick a channel, and hit{' '}
              <strong className="text-[var(--text-primary)]">Copy Webhook URL</strong>.
            </li>
          </ol>
        </div>
      )}
    </div>
  )
}
