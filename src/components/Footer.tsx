import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { BrandMark } from './BrandMark'

export function Footer() {
  const { isAuthenticated } = useAuth()

  return (
    <footer className="mt-auto border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/50">
      <div className="mx-auto flex w-full max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-4 py-6 text-xs text-[var(--text-muted)]">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-[var(--text-primary)] hover:opacity-85 transition-opacity"
        >
          <BrandMark className="h-5 w-auto" />
          <span className="font-display text-sm font-semibold">Nudget</span>
        </Link>

        <div className="flex items-center gap-5">
          <Link to="/" className="hover:text-[var(--text-primary)] transition-colors">
            Home
          </Link>
          {isAuthenticated ? (
            <>
              <Link to="/boards" className="hover:text-[var(--text-primary)] transition-colors">
                Boards
              </Link>
              <Link to="/profile" className="hover:text-[var(--text-primary)] transition-colors">
                Profile
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className="hover:text-[var(--text-primary)] transition-colors">
                Sign In
              </Link>
              <Link to="/register" className="hover:text-[var(--text-primary)] transition-colors">
                Sign Up
              </Link>
            </>
          )}
        </div>

        <span>© {new Date().getFullYear()} Nudget</span>
      </div>
    </footer>
  )
}
