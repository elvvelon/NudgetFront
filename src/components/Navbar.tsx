import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Moon, Sun, LogOut, ArrowUpRight } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { BrandMark } from './BrandMark'
import { Avatar } from './Avatar'

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()

  const [hidden, setHidden] = useState(false)
  const lastScrollY = useRef(0)

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      if (y < 48) {
        setHidden(false)
      } else if (y > lastScrollY.current + 8) {
        setHidden(true)
      } else if (y < lastScrollY.current - 8) {
        setHidden(false)
      }
      lastScrollY.current = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Always show navbar when changing routes
  useEffect(() => {
    setHidden(false)
  }, [location.pathname])

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <header
      className={`sticky top-0 z-40 mx-auto w-full max-w-6xl px-4 pt-4 pb-2 transition-transform duration-250 ease-out ${
        hidden ? '-translate-y-full pointer-events-none' : 'translate-y-0'
      }`}
    >
      <nav className="glass-nav flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 sm:px-5">
        {/* Brand */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-[var(--text-primary)] hover:opacity-90 transition-opacity"
        >
          <BrandMark className="h-7 w-auto" />
          <span className="font-display text-lg font-semibold tracking-tight">Nudget</span>
        </Link>

        {/* Center links */}
        <div className="hidden md:flex items-center gap-1">
          <Link
            to="/"
            className={`rounded-xl px-3.5 py-1.5 text-sm font-medium transition-colors ${
              isActive('/')
                ? 'bg-black/[0.06] dark:bg-white/[0.09] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Home
          </Link>
          {isAuthenticated && (
            <>
              <Link
                to="/boards"
                className={`rounded-xl px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  isActive('/boards')
                    ? 'bg-black/[0.06] dark:bg-white/[0.09] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Boards
              </Link>
              <Link
                to="/profile"
                className={`rounded-xl px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  isActive('/profile')
                    ? 'bg-black/[0.06] dark:bg-white/[0.09] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Profile
              </Link>
            </>
          )}
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          {isAuthenticated && user ? (
            <>
              {!isActive('/boards') && (
                <Link
                  to="/boards"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff8502] px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#ff9829] transition-colors shadow-sm"
                >
                  <span>Boards</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              )}
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-black/[0.03] dark:bg-white/[0.04] px-2 py-1.5 hover:border-[var(--border-strong)] transition-colors"
                title="Profile"
              >
                <Avatar user={user} size="xs" />
                <span className="hidden sm:inline max-w-[110px] truncate text-xs font-medium text-[var(--text-primary)]">
                  {user.display_name || user.username}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-black/[0.03] dark:bg-white/[0.04] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                title="Sign Out"
                aria-label="Sign Out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-3 py-2 text-xs sm:text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff8502] px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#ff9829] transition-colors shadow-sm"
              >
                <span>Start</span>
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-black/[0.04] dark:bg-white/[0.07] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:text-[#ff8502] transition-colors cursor-pointer"
            title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </nav>
    </header>
  )
}
