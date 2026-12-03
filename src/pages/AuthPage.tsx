import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Loader2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { ApiError } from '../lib/api'
import { DiscordIdHint } from '../components/DiscordHints'
import { BrandMark } from '../components/BrandMark'

interface AuthPageProps {
  mode: 'login' | 'register'
}

export function AuthPage({ mode }: AuthPageProps) {
  const { isAuthenticated, login, register } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const from = (location.state as { from?: string } | null)?.from || '/boards'

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [discordId, setDiscordId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  useEffect(() => {
    setErrorMessage(null)
    setFieldErrors({})
  }, [mode])

  if (isAuthenticated) {
    return <Navigate to={from} replace />
  }

  const isRegister = mode === 'register'

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setFieldErrors({})
    setSubmitting(true)

    try {
      if (isRegister) {
        await register({
          username: username.trim(),
          email: email.trim(),
          password,
          display_name: displayName.trim(),
          discord_id: discordId.trim() || null,
        })
        toast('Welcome to Nudget!', 'success')
      } else {
        await login({ username: username.trim(), password })
        toast('Signed in.', 'success')
      }
      navigate(from, { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message)
        setFieldErrors(err.fieldErrors)
      } else {
        setErrorMessage('Could not reach the server.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const fieldError = (name: string) =>
    fieldErrors[name]?.length ? (
      <p className="mt-1 text-xs text-red-500">{fieldErrors[name].join(' ')}</p>
    ) : null

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left calm brand panel */}
        <div className="surface-panel relative overflow-hidden lg:col-span-5 hidden lg:flex flex-col justify-between rounded-[28px] p-9">
          <div
            className="pointer-events-none absolute -bottom-20 -right-20 h-60 w-60 rounded-full opacity-20 blur-3xl"
            style={{ background: 'radial-gradient(circle, #ff8502 0%, transparent 70%)' }}
            aria-hidden="true"
          />

          <div className="relative z-10">
            <BrandMark className="h-12 w-auto" />
            <h1 className="mt-8 font-display text-3xl font-semibold leading-tight text-[var(--text-primary)]">
              {isRegister ? 'Just start.' : 'Welcome back.'}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {isRegister
                ? 'One quiet place to sort your tasks and get gentle nudges in Discord.'
                : 'Pick up right where you left off.'}
            </p>
          </div>

          <div className="relative z-10 flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <span className="h-2 w-2 rounded-full bg-[#ff8502]" />
            <span className="h-2 w-2 rounded-full bg-[#ddb207]" />
            <span className="ml-1">Nudget</span>
          </div>
        </div>

        {/* Right form card */}
        <div className="surface-card lg:col-span-7 rounded-[28px] p-6 sm:p-9">
          <div className="inline-flex rounded-2xl border border-[var(--border-subtle)] bg-black/[0.03] dark:bg-white/[0.04] p-1">
            <Link
              to="/login"
              className={`rounded-xl px-4 py-1.5 text-sm font-medium transition-colors ${
                !isRegister
                  ? 'bg-[#ff8502] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className={`rounded-xl px-4 py-1.5 text-sm font-medium transition-colors ${
                isRegister
                  ? 'bg-[#ff8502] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Sign Up
            </Link>
          </div>

          <h2 className="mt-6 font-display text-2xl font-semibold text-[var(--text-primary)]">
            {isRegister ? 'Create account' : 'Sign in'}
          </h2>

          {errorMessage && (
            <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className={isRegister ? 'grid grid-cols-1 sm:grid-cols-2 gap-4' : ''}>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Username <span className="text-[#ff8502]">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Username"
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none transition-colors"
                />
                {fieldError('username')}
              </div>

              {isRegister && (
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Display name"
                    className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none transition-colors"
                  />
                  {fieldError('display_name')}
                </div>
              )}
            </div>

            {isRegister && (
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Email <span className="text-[#ff8502]">*</span>
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none transition-colors"
                />
                {fieldError('email')}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Password <span className="text-[#ff8502]">*</span>
              </label>
              <input
                type="password"
                required
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none transition-colors"
              />
              {fieldError('password')}
            </div>

            {isRegister && (
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Discord ID <span className="text-[var(--text-muted)]">(optional)</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={discordId}
                  onChange={(e) => setDiscordId(e.target.value)}
                  placeholder="243198745123456789"
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none transition-colors"
                />
                {fieldError('discord_id')}
                <DiscordIdHint />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#ff8502] px-5 py-3 text-sm font-semibold text-white hover:bg-[#ff9829] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>{isRegister ? 'Create Account' : 'Sign In'}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}
