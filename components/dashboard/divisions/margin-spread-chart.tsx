'use client'

import { divisionColor } from '@/lib/dashboard/colors'
import { formatNumber, formatPercent } from '@/lib/dashboard/format'
import type { DivisionMarginSpread } from '@/lib/dashboard/types'

const TICKS = [0, 25, 50, 75, 100]

export function MarginSpreadChart({
  spreads,
  threshold,
}: {
  spreads: DivisionMarginSpread[]
  threshold: number
}) {
  const description = spreads
    .map(
      (spread) =>
        `${spread.name}: order-line margins range from ${formatPercent(spread.min)} to ${formatPercent(spread.max)} with a median of ${formatPercent(spread.median)}`,
    )
    .join('; ')

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-4 rounded-full bg-muted-foreground/40"
            aria-hidden="true"
          />
          Middle 50% of order lines
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-muted-foreground" aria-hidden="true" />
          Median
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-px bg-negative" aria-hidden="true" />
          Margin threshold {threshold}%
        </span>
      </div>

      <div
        role="img"
        aria-label={`Distribution of gross margin by division. ${description}.`}
        className="flex flex-col gap-6"
      >
        {spreads.map((spread) => {
          const color = divisionColor(spread.name)
          return (
            <div key={spread.name}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="text-[12.5px] leading-5 font-medium text-foreground">
                  {spread.name}
                </span>
                <span className="tnum text-[11.5px] leading-4 text-muted-foreground">
                  Median {formatPercent(spread.median)} · Range{' '}
                  {formatPercent(spread.min)}–{formatPercent(spread.max)} ·{' '}
                  {formatNumber(spread.lines)} lines
                </span>
              </div>
              <div className="relative mt-2.5 h-6">
                <div
                  className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-muted"
                  aria-hidden="true"
                />
                <div
                  className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-border"
                  style={{
                    left: `${spread.min}%`,
                    width: `${Math.max(0, spread.max - spread.min)}%`,
                  }}
                  aria-hidden="true"
                />
                <div
                  className="absolute top-1/2 h-2.5 -translate-y-1/2 rounded-full"
                  style={{
                    left: `${spread.q1}%`,
                    width: `${Math.max(0.6, spread.q3 - spread.q1)}%`,
                    backgroundColor: color,
                    opacity: 0.32,
                  }}
                  aria-hidden="true"
                />
                <div
                  className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card"
                  style={{ left: `${spread.median}%`, backgroundColor: color }}
                  aria-hidden="true"
                />
                <div
                  className="absolute inset-y-0 w-px bg-negative/70"
                  style={{ left: `${Math.min(100, Math.max(0, threshold))}%` }}
                  aria-hidden="true"
                />
              </div>
            </div>
          )
        })}
      </div>

      <div className="tnum mt-3 flex justify-between text-[11px] leading-4 text-muted-foreground">
        {TICKS.map((tick) => (
          <span key={tick}>{tick}%</span>
        ))}
      </div>
    </div>
  )
}
