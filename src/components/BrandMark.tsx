interface BrandMarkProps {
  className?: string
}

export function BrandMark({ className = 'h-6 w-auto' }: BrandMarkProps) {
  return (
    <img
      src="/nudget-logo.png"
      alt="Nudget"
      className={`${className} object-contain select-none`}
      draggable={false}
    />
  )
}
