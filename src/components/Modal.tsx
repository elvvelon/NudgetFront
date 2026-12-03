import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: string
  subtitle?: string
  children: ReactNode
  size?: 'md' | 'lg' | 'xl' | 'fullscreen'
  headerRight?: ReactNode
}

const sizeClasses = {
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  fullscreen: 'max-w-none w-full h-full rounded-none sm:rounded-3xl',
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  size = 'md',
  headerRight,
}: ModalProps) {
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  const isFullscreen = size === 'fullscreen'

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm ${
        isFullscreen ? 'p-0 sm:p-4' : 'p-4'
      }`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`animate-fade-in surface-card relative flex flex-col overflow-hidden shadow-2xl ${
          isFullscreen
            ? sizeClasses.fullscreen
            : `${sizeClasses[size]} w-full max-h-[90vh] rounded-3xl`
        }`}
      >
        {(title || headerRight) && (
          <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-4">
            <div className="min-w-0">
              {title && (
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)] truncate">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{subtitle}</p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {headerRight}
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
        <div className={`flex-1 overflow-y-auto ${isFullscreen ? 'p-0' : 'p-6'}`}>{children}</div>
      </div>
    </div>
  )
}
