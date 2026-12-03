import type { BoardRole, CardPriority } from '../types/api'

export const PRIORITY_META: Record<
  CardPriority,
  { label: string; dot: string; badge: string }
> = {
  low: {
    label: 'Low',
    dot: 'bg-zinc-400',
    badge:
      'bg-zinc-500/10 text-zinc-600 dark:text-zinc-300 border border-zinc-500/20',
  },
  medium: {
    label: 'Medium',
    dot: 'bg-[#ddb207]',
    badge:
      'bg-[#ddb207]/14 text-[#9e7d00] dark:text-[#f0c929] border border-[#ddb207]/30',
  },
  high: {
    label: 'High',
    dot: 'bg-[#ff8502]',
    badge:
      'bg-[#ff8502]/14 text-[#d66e00] dark:text-[#ffa23b] border border-[#ff8502]/30',
  },
  critical: {
    label: 'Critical',
    dot: 'bg-red-500',
    badge:
      'bg-red-500/12 text-red-700 dark:text-red-400 border border-red-500/25',
  },
}

export const ROLE_META: Record<BoardRole, { label: string; badge: string }> = {
  owner: {
    label: 'Owner',
    badge:
      'bg-[#ff8502]/14 text-[#d66e00] dark:text-[#ffa23b] border border-[#ff8502]/30',
  },
  member: {
    label: 'Member',
    badge:
      'bg-black/[0.05] dark:bg-white/[0.08] text-[var(--text-primary)] border border-[var(--border-subtle)]',
  },
  viewer: {
    label: 'Viewer',
    badge:
      'bg-transparent text-[var(--text-secondary)] border border-[var(--border-subtle)]',
  },
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date)
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = new Date(iso)
  const diffMs = Date.now() - date.getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return formatShortDate(iso)
}

export function isCardStale(
  updatedAt: string,
  stagnationDays: number,
  isDoneColumn: boolean
): boolean {
  if (isDoneColumn || stagnationDays <= 0) return false
  const updatedMs = new Date(updatedAt).getTime()
  if (Number.isNaN(updatedMs)) return false
  const daysIdle = (Date.now() - updatedMs) / (1000 * 60 * 60 * 24)
  return daysIdle >= stagnationDays
}

export function isOverdue(dueDate: string | null, isDoneColumn: boolean): boolean {
  if (!dueDate || isDoneColumn) return false
  return new Date(dueDate).getTime() < Date.now()
}

export function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`
}
