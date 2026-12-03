import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Loader2, LogOut, Moon, Sun } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { useToast } from '../contexts/ToastContext'
import { ApiError } from '../lib/api'
import { Avatar } from '../components/Avatar'
import { DiscordIdHint } from '../components/DiscordHints'

export function ProfilePage() {
  const { user, updateProfile, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [displayName, setDisplayName] = useState('')
  const [discordId, setDiscordId] = useState('')
  const [profileImgUrl, setProfileImgUrl] = useState('')
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  useEffect(() => {
    if (!user) return
    setDisplayName(user.display_name || '')
    setDiscordId(user.discord_id || '')
    setProfileImgUrl(user.profile_img_url || '')
  }, [user])

  if (!user) return null

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setFieldErrors({})
    setSaving(true)
    try {
      await updateProfile({
        display_name: displayName.trim(),
        discord_id: discordId.trim() || null,
        profile_img_url: profileImgUrl.trim(),
      })
      toast('Saved.', 'success')
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message)
        setFieldErrors(err.fieldErrors)
      } else {
        setErrorMessage('Failed to save profile.')
      }
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = () => {
    logout()
    toast('Signed out.', 'info')
    navigate('/')
  }

  const previewUser = {
    username: user.username,
    display_name: displayName || user.username,
    profile_img_url: profileImgUrl,
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 space-y-6">
      <h1 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
        Profile
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Summary & Theme Card */}
        <div className="lg:col-span-4 space-y-5">
          <div className="surface-card rounded-[26px] p-6">
            <div className="flex flex-col items-center text-center">
              <Avatar user={previewUser} size="lg" />
              <h2 className="mt-4 font-display text-lg font-semibold text-[var(--text-primary)]">
                {displayName || user.username}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">@{user.username}</p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{user.email}</p>
            </div>
          </div>

          <div className="surface-card rounded-[26px] p-5 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                  theme === 'light'
                    ? 'border-[#ff8502] bg-[#ff8502]/10 text-[#ff8502]'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Sun className="h-4 w-4" />
                Light
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'border-[#ff8502] bg-[#ff8502]/10 text-[#ff8502]'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Moon className="h-4 w-4" />
                Dark
              </button>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/25 bg-red-500/[0.06] py-2.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/15 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Editable profile details */}
        <div className="surface-card lg:col-span-8 rounded-[26px] p-6 sm:p-8">
          {errorMessage && (
            <div className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[var(--text-muted)]">
                  Username
                </label>
                <input
                  type="text"
                  value={user.username}
                  disabled
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.04] dark:bg-white/[0.02] px-3.5 py-2.5 text-sm text-[var(--text-muted)] cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-muted)]">
                  Email
                </label>
                <input
                  type="email"
                  value={user.email}
                  disabled
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.04] dark:bg-white/[0.02] px-3.5 py-2.5 text-sm text-[var(--text-muted)] cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none transition-colors"
              />
              {fieldErrors.display_name && (
                <p className="mt-1 text-xs text-red-500">{fieldErrors.display_name.join(' ')}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Discord ID
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={discordId}
                onChange={(e) => setDiscordId(e.target.value)}
                placeholder="243198745123456789"
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none transition-colors"
              />
              {fieldErrors.discord_id && (
                <p className="mt-1 text-xs text-red-500">{fieldErrors.discord_id.join(' ')}</p>
              )}
              <DiscordIdHint />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Avatar URL
              </label>
              <input
                type="url"
                value={profileImgUrl}
                onChange={(e) => setProfileImgUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none transition-colors"
              />
              {fieldErrors.profile_img_url && (
                <p className="mt-1 text-xs text-red-500">
                  {fieldErrors.profile_img_url.join(' ')}
                </p>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#ff8502] px-5 py-3 text-sm font-semibold text-white hover:bg-[#ff9829] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                <span>Save</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  )
}
