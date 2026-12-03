import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, LogOut, Trash2, UserPlus } from 'lucide-react'
import type { BoardDetail, BoardRole } from '../../types/api'
import { boardsApi, ApiError } from '../../lib/api'
import { ROLE_META } from '../../lib/format'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { Modal } from '../Modal'
import { Avatar } from '../Avatar'

interface BoardMembersModalProps {
  open: boolean
  board: BoardDetail
  isOwner: boolean
  onClose: () => void
  onBoardChanged: () => Promise<void>
}

export function BoardMembersModal({
  open,
  board,
  isOwner,
  onClose,
  onBoardChanged,
}: BoardMembersModalProps) {
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [identifier, setIdentifier] = useState('')
  const [role, setRole] = useState<'member' | 'viewer'>('member')
  const [inviting, setInviting] = useState(false)
  const [busyMemberId, setBusyMemberId] = useState<number | null>(null)

  const handleInvite = async (e: FormEvent) => {
    e.preventDefault()
    const raw = identifier.trim()
    if (!raw) return
    setInviting(true)
    try {
      const payload = raw.includes('@') ? { email: raw, role } : { username: raw, role }
      await boardsApi.inviteMember(board.id, payload)
      setIdentifier('')
      await onBoardChanged()
      toast('Member added.', 'success')
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to invite.', 'error')
    } finally {
      setInviting(false)
    }
  }

  const handleRoleChange = async (memberId: number, nextRole: BoardRole) => {
    setBusyMemberId(memberId)
    try {
      await boardsApi.updateMemberRole(board.id, memberId, nextRole)
      await onBoardChanged()
      toast('Role updated.', 'success')
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to update role.', 'error')
    } finally {
      setBusyMemberId(null)
    }
  }

  const handleRemoveOrLeave = async (memberId: number, isSelf: boolean) => {
    setBusyMemberId(memberId)
    try {
      await boardsApi.removeMember(board.id, memberId)
      if (isSelf) {
        toast('Left board.', 'info')
        navigate('/boards')
      } else {
        await onBoardChanged()
        toast('Member removed.', 'info')
      }
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Action failed.', 'error')
    } finally {
      setBusyMemberId(null)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Members" size="md">
      <div className="space-y-5">
        {isOwner && (
          <form
            onSubmit={handleInvite}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-3.5 space-y-2.5"
          >
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Username or email"
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#ff8502] focus:outline-none"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as 'member' | 'viewer')}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[#ff8502] focus:outline-none"
              >
                <option value="member">Member</option>
                <option value="viewer">Viewer</option>
              </select>
              <button
                type="submit"
                disabled={inviting || !identifier.trim()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#ff8502] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff9829] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {inviting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <UserPlus className="h-3.5 w-3.5" />
                )}
                Invite
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {board.members.map((member) => {
            const isSelf = user?.id === member.user.id
            const roleMeta = ROLE_META[member.role]
            const busy = busyMemberId === member.id

            return (
              <div
                key={member.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-black/[0.015] dark:bg-white/[0.02] px-3.5 py-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar user={member.user} size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {member.user.display_name || member.user.username}
                      {isSelf && (
                        <span className="ml-1.5 text-[11px] text-[var(--text-muted)]">(you)</span>
                      )}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] truncate">
                      @{member.user.username}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isOwner ? (
                    <select
                      disabled={busy}
                      value={member.role}
                      onChange={(e) =>
                        void handleRoleChange(member.id, e.target.value as BoardRole)
                      }
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:border-[#ff8502] focus:outline-none"
                    >
                      <option value="owner">Owner</option>
                      <option value="member">Member</option>
                      <option value="viewer">Viewer</option>
                    </select>
                  ) : (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${roleMeta.badge}`}
                    >
                      {roleMeta.label}
                    </span>
                  )}

                  {(isOwner || isSelf) && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRemoveOrLeave(member.id, isSelf)}
                      title={isSelf ? 'Leave board' : 'Remove member'}
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-red-500/40 hover:text-red-500 transition-colors cursor-pointer"
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isSelf ? (
                        <LogOut className="h-3.5 w-3.5" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </Modal>
  )
}
