import type { ReactNode } from 'react'
import type { ActionNeeded, Segment } from '@/lib/dashboard/types'
import { cn } from '@/lib/utils'

const ACTION_STYLES: Record<ActionNeeded, string> = {
  Maintain: 'bg-positive/10 text-positive',
  Repricing: 'bg-warning/10 text-warning',
  'Cost Renegotiation': 'bg-primary/10 text-brand',
  'Discontinuation Review': 'bg-negative/10 text-negative',
}

export function ActionBadge({ action }: { action: ActionNeeded }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11.5px] leading-4 font-medium whitespace-nowrap',
        ACTION_STYLES[action],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {action}
    </span>
  )
}

export const SEGMENT_LABELS: Record<Segment, string> = {
  'High-profit/High-margin': 'High profit / high margin',
  'High-sales/Low-margin': 'High sales / low margin',
  'Low-sales/Low-profit': 'Low sales / low profit',
  Other: 'Other',
}

export function SegmentLabel({ segment }: { segment: Segment }) {
  return <span className="text-[12.5px] text-muted-foreground">{SEGMENT_LABELS[segment]}</span>
}

export function StatusBadge({
  tone,
  children,
}: {
  tone: 'positive' | 'negative' | 'warning' | 'neutral' | 'brand'
  children: ReactNode
}) {
  const tones = {
    positive: 'bg-positive/10 text-positive',
    negative: 'bg-negative/10 text-negative',
    warning: 'bg-warning/10 text-warning',
    neutral: 'bg-muted text-muted-foreground',
    brand: 'bg-brand-tint text-brand',
  } as const
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11.5px] leading-4 font-medium whitespace-nowrap',
        tones[tone],
      )}
    >
      {children}
    </span>
  )
}
