import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { formatPoints, formatSignedPercent } from '@/lib/dashboard/format'
import { cn } from '@/lib/utils'

interface DeltaPillProps {
  value: number | null | undefined
  kind?: 'percent' | 'points'
  goodWhenUp?: boolean
  className?: string
}

export function DeltaPill({
  value,
  kind = 'percent',
  goodWhenUp = true,
  className,
}: DeltaPillProps) {
  if (value == null || !Number.isFinite(value)) {
    return (
      <span
        className={cn(
          'inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-[11.5px] leading-4 font-medium text-muted-foreground',
          className,
        )}
      >
        No prior data
      </span>
    )
  }

  const direction = value > 0.0001 ? 'up' : value < -0.0001 ? 'down' : 'flat'
  const isGood = direction === 'flat' ? null : (direction === 'up') === goodWhenUp
  const tone =
    isGood === null
      ? 'bg-muted text-muted-foreground'
      : isGood
        ? 'bg-positive/10 text-positive'
        : 'bg-negative/10 text-negative'
  const Icon = direction === 'up' ? ArrowUpRight : direction === 'down' ? ArrowDownRight : Minus
  const text = kind === 'points' ? formatPoints(value) : formatSignedPercent(value)

  return (
    <span
      className={cn(
        'tnum inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11.5px] leading-4 font-medium',
        tone,
        className,
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {text}
    </span>
  )
}
