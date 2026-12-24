'use client'

import { StatusBadge } from '../ui/status-badge'
import { divisionColor } from '@/lib/dashboard/colors'
import {
  formatCurrency,
  formatPercent,
  formatPoints,
} from '@/lib/dashboard/format'
import type { DivisionRow } from '@/lib/dashboard/types'
import { cn } from '@/lib/utils'

function ShareBar({
  label,
  value,
  color,
}: {
  label: string
  value: number
  color: string
}) {
  return (
    <span className="flex items-center gap-2">
      <span className="w-[52px] shrink-0 text-[11px] leading-4 text-muted-foreground">
        {label}
      </span>
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
        <span
          className="block h-full rounded-full"
          style={{
            width: `${Math.max(2, Math.min(100, value))}%`,
            backgroundColor: color,
          }}
        />
      </span>
      <span className="tnum w-11 shrink-0 text-right text-[11px] leading-4 text-muted-foreground">
        {formatPercent(value)}
      </span>
    </span>
  )
}

export function DivisionCards({
  divisions,
  focus,
  onToggle,
}: {
  divisions: DivisionRow[]
  focus: string | null
  onToggle: (name: string) => void
}) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {divisions.map((division) => {
        const active = focus === division.name
        const dimmed = focus !== null && !active
        return (
          <button
            key={division.name}
            type="button"
            aria-pressed={active}
            onClick={() => onToggle(division.name)}
            className={cn(
              'panel flex flex-col p-5 text-left transition-all duration-150 focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none',
              active
                ? 'border-primary ring-2 ring-primary/20'
                : 'hover:border-primary/40',
              dimmed && 'opacity-70',
            )}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <span
                  className="size-2.5 rounded-[3px]"
                  style={{ backgroundColor: divisionColor(division.name) }}
                  aria-hidden="true"
                />
                <span className="text-[14px] leading-5 font-semibold text-foreground">
                  {division.name}
                </span>
              </span>
              {division.imbalanceFlag ? (
                <StatusBadge tone="warning">
                  Imbalance {formatPoints(division.imbalance)}
                </StatusBadge>
              ) : (
                <StatusBadge tone="positive">Balanced</StatusBadge>
              )}
            </span>

            <span className="tnum mt-3 block text-[24px] leading-7 font-semibold tracking-[-0.02em] text-foreground">
              {formatCurrency(division.sales)}
            </span>
            <span className="mt-0.5 block text-xs leading-4 text-muted-foreground">
              {division.products} {division.products === 1 ? 'product' : 'products'} ·{' '}
              {formatPercent(division.margin)} gross margin
            </span>

            <span className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-3">
              <span className="block">
                <span className="block text-[11px] leading-4 text-muted-foreground">
                  Gross profit
                </span>
                <span className="tnum mt-0.5 block text-[13px] leading-5 font-medium text-foreground">
                  {formatCurrency(division.profit)}
                </span>
              </span>
              <span className="block">
                <span className="block text-[11px] leading-4 text-muted-foreground">
                  Share of profit
                </span>
                <span className="tnum mt-0.5 block text-[13px] leading-5 font-medium text-foreground">
                  {formatPercent(division.profitShare)}
                </span>
              </span>
            </span>

            <span className="mt-3.5 flex flex-col gap-1.5">
              <ShareBar label="Revenue" value={division.revenueShare} color="var(--chart-1)" />
              <ShareBar label="Profit" value={division.profitShare} color="var(--chart-2)" />
            </span>
          </button>
        )
      })}
    </div>
  )
}
