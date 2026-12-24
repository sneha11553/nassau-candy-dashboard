import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { MonthlyPoint } from '@/lib/dashboard/types'
import { DeltaPill } from './delta-pill'
import { Sparkline } from './sparkline'

interface KpiCardProps {
  label: string
  value: string
  icon: LucideIcon
  hint?: ReactNode
  delta?: number | null
  deltaKind?: 'percent' | 'points'
  deltaLabel?: string
  goodWhenUp?: boolean
  monthly?: MonthlyPoint[]
  sparkKey?: 'sales' | 'profit' | 'margin' | 'cost'
  sparkColor?: string
  badge?: ReactNode
  variant?: 'actual' | 'simulated'
  valueTone?: 'default' | 'positive' | 'negative'
}

export function KpiCard({
  label,
  value,
  icon: Icon,
  hint,
  delta,
  deltaKind = 'percent',
  deltaLabel,
  goodWhenUp = true,
  monthly,
  sparkKey,
  sparkColor = 'var(--chart-1)',
  badge,
  variant = 'actual',
  valueTone = 'default',
}: KpiCardProps) {
  return (
    <div
      className={
        variant === 'simulated'
          ? 'flex flex-col rounded-lg border border-dashed border-primary/40 bg-card p-5 shadow-panel'
          : 'panel flex flex-col p-5'
      }
    >
      <div className="flex items-start justify-between gap-3">
        <span className="min-w-0 text-[13px] leading-5 font-medium text-muted-foreground">
          {label}
        </span>
        <span
          className={
            variant === 'simulated'
              ? 'grid size-8 shrink-0 place-items-center rounded-lg bg-brand-tint text-brand'
              : 'grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground'
          }
        >
          <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span
          className={
            valueTone === 'positive'
              ? 'tnum text-[28px] leading-none font-semibold tracking-[-0.025em] text-positive'
              : valueTone === 'negative'
                ? 'tnum text-[28px] leading-none font-semibold tracking-[-0.025em] text-negative'
                : 'tnum text-[28px] leading-none font-semibold tracking-[-0.025em] text-foreground'
          }
        >
          {value}
        </span>
        {badge}
      </div>

      {(delta !== undefined || deltaLabel) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-4">
          {delta !== undefined && (
            <DeltaPill value={delta} kind={deltaKind} goodWhenUp={goodWhenUp} />
          )}
          {deltaLabel && <span className="text-muted-foreground">{deltaLabel}</span>}
        </div>
      )}

      {hint && <div className="mt-1.5 text-xs leading-4 text-muted-foreground">{hint}</div>}

      {monthly && sparkKey && (
        <div className="mt-3">
          <Sparkline data={monthly} dataKey={sparkKey} color={sparkColor} />
        </div>
      )}
    </div>
  )
}
