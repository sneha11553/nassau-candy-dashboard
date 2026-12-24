'use client'

import Link from 'next/link'
import { ArrowUpRight, type LucideIcon } from 'lucide-react'
import { DeltaPill } from '../ui/delta-pill'
import { Sparkline } from '../ui/sparkline'
import { useAnimatedNumber } from '../three/use-animated-number'
import { formatCurrency, formatPercent } from '@/lib/dashboard/format'
import type { MonthlyPoint } from '@/lib/dashboard/types'
import { cn } from '@/lib/utils'

export interface FloatingKpiProps {
  label: string
  value: number
  format: 'currency' | 'percent'
  icon: LucideIcon
  href: string
  hint: string
  delta?: number | null
  deltaKind?: 'percent' | 'points'
  deltaLabel?: string
  goodWhenUp?: boolean
  monthly?: MonthlyPoint[]
  sparkKey?: 'sales' | 'profit' | 'margin' | 'cost'
  sparkColor?: string
  className?: string
}

export function FloatingKpi({
  label,
  value,
  format,
  icon: Icon,
  href,
  hint,
  delta,
  deltaKind = 'percent',
  deltaLabel,
  goodWhenUp = true,
  monthly,
  sparkKey,
  sparkColor = 'var(--chart-1)',
  className,
}: FloatingKpiProps) {
  const animated = useAnimatedNumber(value, 850, label)
  const display = format === 'currency' ? formatCurrency(animated) : formatPercent(animated)

  return (
    <Link
      href={href}
      className={cn(
        'glass-card group relative flex flex-col rounded-xl p-4 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] leading-4 font-medium text-muted-foreground">{label}</span>
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-tint text-brand">
          <Icon className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
        </span>
      </div>

      <div className="mt-1.5 flex items-baseline gap-2">
        <span className="tnum font-display text-[26px] leading-8 font-semibold tracking-[-0.03em] text-foreground">
          {display}
        </span>
        <ArrowUpRight
          className="size-3.5 shrink-0 -translate-y-0.5 text-muted-foreground opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:text-brand group-hover:opacity-100"
          aria-hidden="true"
        />
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] leading-4">
        {delta !== undefined && (
          <DeltaPill value={delta} kind={deltaKind} goodWhenUp={goodWhenUp} />
        )}
        {deltaLabel && <span className="text-muted-foreground">{deltaLabel}</span>}
      </div>

      <p className="mt-1 text-[11px] leading-4 text-muted-foreground">{hint}</p>

      {monthly && sparkKey && (
        <div className="mt-auto pt-2">
          <Sparkline data={monthly} dataKey={sparkKey} color={sparkColor} height={34} />
        </div>
      )}
    </Link>
  )
}
