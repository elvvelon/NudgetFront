import { useState } from 'react'
import type { UserShort } from '../types/api'

interface AvatarProps {
  user: Pick<UserShort, 'username' | 'display_name' | 'profile_img_url'>
  size?: 'xs' | 'sm' | 'md' | 'lg'
  className?: string
}

const sizeMap = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-7 w-7 text-xs',
  md: 'h-9 w-9 text-sm',
  lg: 'h-16 w-16 text-xl',
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return name.slice(0, 2).toUpperCase() || '?'
}

export function Avatar({ user, size = 'sm', className = '' }: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false)
  const label = user.display_name || user.username
  const showImage = Boolean(user.profile_img_url) && !imgFailed

  if (showImage) {
    return (
      <img
        src={user.profile_img_url}
        alt={label}
        title={label}
        onError={() => setImgFailed(true)}
        className={`${sizeMap[size]} rounded-full object-cover ring-1 ring-black/10 dark:ring-white/15 shrink-0 ${className}`}
      />
    )
  }

  return (
    <span
      title={label}
      className={`${sizeMap[size]} inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ddb207]/20 to-[#ff8502]/20 font-semibold text-[#ff8502] ring-1 ring-[#ff8502]/30 select-none ${className}`}
    >
      {getInitials(label)}
    </span>
  )
}
