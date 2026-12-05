import { Link } from 'react-router-dom'
import { ArrowUpRight, BellRing, Columns3, Sparkles } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { BrandMark } from '../components/BrandMark'

const HIGHLIGHTS = [
  {
    icon: Sparkles,
    title: 'Stuck starting from scratch?',
    body: 'Drop a rough idea — Nudget AI breaks it into clear tasks and checklists you can review and add.',
    accent: 'from-[#ddb207]/20 to-[#ff8502]/15 text-[#ff8502]',
  },
  {
    icon: BellRing,
    title: 'Projects fading away?',
    body: 'Connect Discord once — get gentle nudges before planned features collect dust, or ping a teammate in one tap.',
    accent: 'from-[#ff8502]/20 to-[#ddb207]/15 text-[#ff8502]',
  },
  {
    icon: Columns3,
    title: 'Everything on its shelf.',
    body: 'Clean columns and tiny checklists so you can exhale, pick one card, and just start.',
    accent: 'from-[#ddb207]/20 to-[#ddb207]/10 text-[#ddb207]',
  },
] as const

export function LandingPage() {
  const { isAuthenticated } = useAuth()
  const boardsTarget = isAuthenticated ? '/boards' : '/register'

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pt-8 pb-20 space-y-6">
      {/* Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Calm Intro Card */}
        <div className="surface-card lg:col-span-5 flex flex-col justify-between rounded-[30px] p-8 sm:p-10 min-h-[430px]">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2.5">
              <BrandMark className="h-9 w-auto" />
              <span className="rounded-full border border-[#ddb207]/35 bg-[#ddb207]/10 px-3 py-1 text-xs font-medium text-[#b59000] dark:text-[#f0c929]">
                Take it easy, get it done
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)] leading-[1.08]">
              Breathe.
              <br />
              Sort it out.
              <br />
              <span className="bg-gradient-to-r from-[#ddb207] to-[#ff8502] bg-clip-text text-transparent">
                Start moving.
              </span>
            </h1>

            <p className="text-base leading-relaxed text-[var(--text-secondary)] max-w-sm">
              A quiet Kanban board with friendly Discord nudges so your ideas actually get finished.
            </p>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Link
              to={boardsTarget}
              className="group inline-flex items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-black/[0.03] dark:bg-white/[0.05] p-1.5 pr-5 hover:border-[#ff8502]/60 transition-all"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff8502] text-white group-hover:bg-[#ff9829] transition-colors">
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
              <span className="text-sm font-medium text-[var(--text-primary)]">
                {isAuthenticated ? 'Open Boards' : 'Go to Boards'}
              </span>
            </Link>

            {!isAuthenticated && (
              <Link
                to="/login"
                className="rounded-2xl px-4 py-3 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>

        {/* Right Airy Visual Placeholder Board */}
        <div className="surface-panel relative lg:col-span-7 flex flex-col justify-between overflow-hidden rounded-[30px] p-7 sm:p-10 min-h-[430px]">
          {/* Soft warm ambient glow */}
          <div
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full opacity-20 blur-3xl"
            style={{ background: 'radial-gradient(circle, #ff8502 0%, transparent 70%)' }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full opacity-15 blur-3xl"
            style={{ background: 'radial-gradient(circle, #ddb207 0%, transparent 70%)' }}
            aria-hidden="true"
          />

          {/* Abstract minimal Kanban visual */}
          <div className="relative z-10 grid grid-cols-3 gap-3.5 my-auto">
            {/* Column 1 placeholder */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 backdrop-blur-sm p-3.5 space-y-3">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#ddb207]" />
                <div className="h-2.5 w-14 rounded-full bg-current opacity-20" />
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)]/70 p-3 space-y-2">
                <div className="h-2.5 w-4/5 rounded-full bg-current opacity-25" />
                <div className="h-2 w-1/2 rounded-full bg-current opacity-12" />
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)]/70 p-3 space-y-2">
                <div className="h-2.5 w-3/4 rounded-full bg-current opacity-20" />
                <div className="h-2 w-2/5 rounded-full bg-current opacity-12" />
              </div>
            </div>

            {/* Column 2 highlighted active card */}
            <div className="rounded-2xl border border-[#ff8502]/35 bg-[var(--bg-surface)]/95 backdrop-blur-sm p-3.5 space-y-3 shadow-lg">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#ff8502]" />
                <div className="h-2.5 w-16 rounded-full bg-current opacity-30" />
              </div>
              <div className="rounded-xl border border-[#ff8502]/40 bg-[#ff8502]/[0.07] p-3 space-y-2.5">
                <div className="h-2.5 w-5/6 rounded-full bg-current opacity-35" />
                <div className="h-2 w-3/5 rounded-full bg-current opacity-18" />
                <div className="flex items-center justify-between pt-1">
                  <div className="flex -space-x-1">
                    <span className="h-5 w-5 rounded-full bg-[#ff8502]/25 ring-2 ring-[var(--bg-surface)]" />
                    <span className="h-5 w-5 rounded-full bg-[#ddb207]/30 ring-2 ring-[var(--bg-surface)]" />
                  </div>
                  <span className="rounded-lg bg-[#ff8502] px-2 py-0.5 text-[10px] font-semibold text-white">
                    Nudge
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)]/70 p-3 space-y-2">
                <div className="h-2.5 w-2/3 rounded-full bg-current opacity-20" />
                <div className="h-2 w-1/3 rounded-full bg-current opacity-12" />
              </div>
            </div>

            {/* Column 3 placeholder */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 backdrop-blur-sm p-3.5 space-y-3">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <div className="h-2.5 w-10 rounded-full bg-current opacity-20" />
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)]/70 p-3 space-y-2 opacity-75">
                <div className="h-2.5 w-3/4 rounded-full bg-current opacity-20" />
                <div className="h-2 w-1/2 rounded-full bg-emerald-500/40" />
              </div>
              <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-4 flex items-center justify-center">
                <BrandMark className="h-7 w-auto opacity-85" />
              </div>
            </div>
          </div>

          {/* Floating calm Discord nudge preview */}
          <div className="relative z-10 mt-8 flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 backdrop-blur-md px-5 py-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#ddb207]/25 to-[#ff8502]/25 text-[#ff8502]">
                <BellRing className="h-4 w-4" />
              </span>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] truncate">
                <strong className="text-[var(--text-primary)]">@teammate</strong> — gentle nudge on your open task
              </p>
            </div>
            <span className="hidden sm:inline-block h-2 w-2 shrink-0 rounded-full bg-[#ff8502]" />
          </div>
        </div>
      </section>

      {/* Three calm feature cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {HIGHLIGHTS.map((item) => {
          const Icon = item.icon
          return (
            <div
              key={item.title}
              className="surface-card flex flex-col justify-between rounded-[28px] p-7 space-y-5"
            >
              <span
                className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${item.accent}`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <div className="space-y-2">
                <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                  {item.title}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {item.body}
                </p>
              </div>
            </div>
          )
        })}
      </section>
    </main>
  )
}
