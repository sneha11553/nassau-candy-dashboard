'use client'

import { Fragment, type ReactNode } from 'react'
import Link from 'next/link'
import { ArrowRight, Settings2 } from 'lucide-react'
import { useDashboardReady } from '../dashboard-provider'
import { ACTION_COLORS, ACTION_ORDER, divisionColor } from '@/lib/dashboard/colors'
import {
  computePareto,
  divisionMarginSpread,
  needsAttention,
  relativeChange,
} from '@/lib/dashboard/metrics'
import {
  formatCurrency,
  formatMonthShort,
  formatMonthShortYear,
  formatPercent,
  formatSignedPercent,
  shortProductName,
} from '@/lib/dashboard/format'
import type {
  DivisionMarginSpread,
  MonthlyPoint,
  ParetoResult,
  ProductRow,
} from '@/lib/dashboard/types'
import { cn } from '@/lib/utils'

const VIEW_W = 200

function VisualEmpty() {
  return <span className="text-[11px] font-medium text-muted-foreground">Not enough data</span>
}

function ProfitEngineVisual({ products }: { products: ProductRow[] }) {
  const sorted = [...products].sort((a, b) => b.profit - a.profit)
  const bars = sorted.slice(0, 6)
  if (!bars.length) return <VisualEmpty />

  const max = Math.max(...bars.map((product) => product.profit), 1)
  const totalProfit = sorted.reduce((sum, product) => sum + product.profit, 0)
  const topShare = sorted.slice(0, 5).reduce((sum, product) => sum + product.profit, 0)
  const caption =
    totalProfit > 0 ? `Top 5 = ${Math.round((topShare / totalProfit) * 100)}% of profit` : ''

  const baseline = 104
  const chartTop = 8
  const slot = VIEW_W / bars.length
  const barWidth = Math.min(22, slot * 0.6)

  return (
    <div className="flex h-full w-full max-w-[210px] flex-col justify-center gap-2">
      <div className="min-h-0 w-full flex-1">
        <svg viewBox={`0 0 ${VIEW_W} 112`} className="h-full w-full" aria-hidden="true">
          <line x1={0} y1={baseline} x2={VIEW_W} y2={baseline} stroke="var(--border)" strokeWidth={1} />
          {bars.map((product, index) => {
            const height = Math.max(4, (product.profit / max) * (baseline - chartTop))
            const x = index * slot + (slot - barWidth) / 2
            return (
              <rect
                key={product.name}
                x={x}
                y={baseline - height}
                width={barWidth}
                height={height}
                rx={5}
                fill="var(--brand)"
                opacity={index === 0 ? 1 : Math.max(0.2, 0.78 - index * 0.11)}
              />
            )
          })}
        </svg>
      </div>
      {caption ? (
        <span className="text-center text-[10px] leading-3.5 font-medium text-muted-foreground">
          {caption}
        </span>
      ) : null}
    </div>
  )
}

function MarginSpreadVisual({
  spreads,
  threshold,
}: {
  spreads: DivisionMarginSpread[]
  threshold: number
}) {
  if (!spreads.length) return <VisualEmpty />

  const rows = spreads.slice(0, 4)
  const values = [...rows.flatMap((row) => [row.min, row.max]), threshold]
  const lo = Math.max(0, Math.floor((Math.min(...values) - 6) / 10) * 10)
  const hi = Math.max(lo + 10, Math.min(100, Math.ceil((Math.max(...values) + 6) / 10) * 10))
  const pct = (value: number) =>
    ((Math.min(hi, Math.max(lo, value)) - lo) / (hi - lo)) * 100

  return (
    <div className="relative grid w-full max-w-[210px] grid-cols-[54px_minmax(0,1fr)] items-center gap-x-1.5 gap-y-4 pt-4">
      {rows.map((row) => {
        const accent = divisionColor(row.name)
        const boxLeft = pct(row.q1)
        const boxRight = pct(row.q3)
        return (
          <Fragment key={row.name}>
            <span className="truncate text-[10.5px] leading-4 font-medium text-muted-foreground">
              {row.name}
            </span>
            <span className="relative block h-4">
              <span
                className="absolute top-1/2 h-[2px] -translate-y-1/2 rounded-full"
                style={{
                  left: `${pct(row.min)}%`,
                  width: `${Math.max(1.5, pct(row.max) - pct(row.min))}%`,
                  backgroundColor: accent,
                  opacity: 0.45,
                }}
              />
              <span
                className="absolute top-1/2 h-4 -translate-y-1/2 rounded-[5px] border"
                style={{
                  left: `${boxLeft}%`,
                  width: `${Math.max(2, boxRight - boxLeft)}%`,
                  backgroundColor: `color-mix(in oklab, ${accent} 18%, transparent)`,
                  borderColor: accent,
                }}
              />
              <span
                className="absolute top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full"
                style={{ left: `${pct(row.median)}%`, backgroundColor: accent }}
              />
            </span>
          </Fragment>
        )
      })}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 left-[60px]"
      >
        <span
          className="absolute -top-4 bottom-0 w-px border-l border-dashed border-muted-foreground/60"
          style={{ left: `${pct(threshold)}%` }}
        />
        <span
          className="absolute -top-4 -translate-x-1/2 text-[9.5px] leading-3 font-semibold text-muted-foreground"
          style={{ left: `${pct(threshold)}%` }}
        >
          {`${threshold}%`}
        </span>
      </span>
    </div>
  )
}

function ConcentrationVisual({ pareto }: { pareto: ParetoResult }) {
  const points = pareto.points
  if (points.length < 2) return <VisualEmpty />

  const left = 6
  const right = 194
  const top = 18
  const bottom = 122
  const x = (index: number) => left + (index / (points.length - 1)) * (right - left)
  const y = (percent: number) =>
    bottom - (Math.min(100, Math.max(0, percent)) / 100) * (bottom - top)
  const coords = points.map((point, index) => [x(index), y(point.cumulative)] as const)
  const line = coords
    .map(([cx, cy], index) => `${index === 0 ? 'M' : 'L'} ${cx.toFixed(1)} ${cy.toFixed(1)}`)
    .join(' ')
  const area = `${line} L ${right} ${bottom} L ${left} ${bottom} Z`

  let crossIndex = points.findIndex((point) => point.cumulative >= pareto.threshold)
  if (crossIndex < 0) crossIndex = points.length - 1
  const prevIndex = Math.max(0, crossIndex - 1)
  const span = points[crossIndex].cumulative - points[prevIndex].cumulative
  const ratio =
    crossIndex > 0 && span > 0
      ? Math.min(1, Math.max(0, (pareto.threshold - points[prevIndex].cumulative) / span))
      : 0
  const crossX = x(prevIndex) + ratio * (x(crossIndex) - x(prevIndex))
  const goalY = y(pareto.threshold)

  return (
    <div className="flex h-full w-full max-w-[210px] items-center justify-center">
      <svg viewBox={`0 0 ${VIEW_W} 140`} className="h-full w-full" aria-hidden="true">
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border)" strokeWidth={1} />
        <line
          x1={left}
          x2={right}
          y1={goalY}
          y2={goalY}
          stroke="var(--muted-foreground)"
          strokeOpacity={0.5}
          strokeWidth={1}
          strokeDasharray="3 3"
        />
        <text
          x={left}
          y={goalY - 5}
          fontSize={10}
          fontWeight={600}
          fill="var(--muted-foreground)"
          style={{ fontFamily: 'var(--font-sans)' }}
        >
          {`${pareto.threshold}%`}
        </text>
        <path d={area} fill="var(--positive)" fillOpacity={0.14} />
        <path
          d={line}
          fill="none"
          stroke="var(--positive)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <line
          x1={crossX}
          y1={goalY}
          x2={crossX}
          y2={bottom}
          stroke="var(--positive)"
          strokeOpacity={0.35}
          strokeWidth={1}
          strokeDasharray="2 3"
        />
        <circle
          cx={crossX}
          cy={goalY}
          r={4}
          fill="var(--positive)"
          stroke="var(--tint-mint)"
          strokeWidth={2}
        />
      </svg>
    </div>
  )
}

function MarginRiskVisual({
  weakest,
  threshold,
  overallMargin,
}: {
  weakest: ProductRow | null
  threshold: number
  overallMargin: number
}) {
  if (!weakest) return <VisualEmpty />

  const left = 6
  const right = 194
  const barY = 16
  const barHeight = 9
  const x = (value: number) =>
    left + (Math.min(100, Math.max(0, value)) / 100) * (right - left)
  const thresholdX = x(threshold)
  const weakestX = x(weakest.margin)
  const overallX = x(overallMargin)

  return (
    <div className="mx-auto flex w-full max-w-[210px] flex-col justify-center gap-1">
      <span className="text-[10px] font-semibold tracking-[0.09em] text-muted-foreground uppercase">
        Weakest margin
      </span>
      <span className="tnum font-display text-[30px] leading-9 font-semibold tracking-[-0.02em] text-negative">
        {formatPercent(weakest.margin)}
      </span>
      <span className="truncate text-[11.5px] leading-4 font-medium text-foreground/75">
        {shortProductName(weakest.name)}
      </span>
      <svg viewBox="0 0 200 46" className="mt-1.5 h-auto w-full" aria-hidden="true">
        <rect
          x={left}
          y={barY}
          width={right - left}
          height={barHeight}
          rx={barHeight / 2}
          fill="var(--card)"
        />
        <rect
          x={left}
          y={barY}
          width={Math.max(barHeight, thresholdX - left)}
          height={barHeight}
          rx={barHeight / 2}
          fill="var(--negative)"
          fillOpacity={0.22}
        />
        <line
          x1={thresholdX}
          x2={thresholdX}
          y1={barY - 5}
          y2={barY + barHeight + 5}
          stroke="var(--muted-foreground)"
          strokeOpacity={0.6}
          strokeWidth={1.2}
        />
        <circle
          cx={weakestX}
          cy={barY + barHeight / 2}
          r={5}
          fill="var(--negative)"
          stroke="var(--tint-rose)"
          strokeWidth={2}
        />
        <circle
          cx={overallX}
          cy={barY + barHeight / 2}
          r={4}
          fill="var(--foreground)"
          stroke="var(--tint-rose)"
          strokeWidth={2}
        />
      </svg>
      <div className="mt-0.5 flex items-center justify-between text-[9.5px] leading-3 font-medium text-muted-foreground">
        <span>{`Threshold ${threshold}%`}</span>
        <span>{`Overall ${formatPercent(overallMargin)}`}</span>
      </div>
    </div>
  )
}

function ActionFlagsVisual({ products }: { products: ProductRow[] }) {
  const items = ACTION_ORDER.filter((action) => action !== 'Maintain')
    .map((action) => ({
      label: action,
      count: products.filter((product) => product.action === action).length,
      color: ACTION_COLORS[action],
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count)

  if (!items.length) {
    return (
      <span className="inline-flex items-center gap-2 rounded-lg bg-card/80 px-3 py-2 text-[11px] font-medium text-muted-foreground">
        <span className="size-2 rounded-full bg-positive" aria-hidden="true" />
        No actions queued
      </span>
    )
  }

  return (
    <div className="flex w-full max-w-[210px] flex-col gap-2">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex items-center gap-2 rounded-lg bg-card/80 px-2.5 py-1.5"
        >
          <span
            className="size-2 shrink-0 rounded-full"
            style={{ backgroundColor: item.color }}
          />
          <span className="min-w-0 flex-1 text-[11px] leading-4 font-medium text-foreground">
            {item.label}
          </span>
          <span className="tnum shrink-0 text-[12.5px] leading-4 font-semibold text-foreground">
            {item.count}
          </span>
        </div>
      ))}
    </div>
  )
}

function smoothLine(points: ReadonlyArray<readonly [number, number]>): string {
  if (!points.length) return ''
  let path = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`
  for (let index = 1; index < points.length; index += 1) {
    const [prevX, prevY] = points[index - 1]
    const [currX, currY] = points[index]
    const midX = (prevX + currX) / 2
    path += ` C ${midX.toFixed(1)} ${prevY.toFixed(1)}, ${midX.toFixed(1)} ${currY.toFixed(1)}, ${currX.toFixed(1)} ${currY.toFixed(1)}`
  }
  return path
}

function MomentumVisual({ monthly }: { monthly: MonthlyPoint[] }) {
  if (monthly.length < 2) return <VisualEmpty />

  const left = 5
  const right = 195
  const top = 8
  const bottom = 104
  const max = Math.max(...monthly.map((point) => point.profit), 1)
  const x = (index: number) => left + (index / (monthly.length - 1)) * (right - left)
  const y = (value: number) => bottom - (Math.max(0, value) / max) * (bottom - top)
  const coords = monthly.map((point, index) => [x(index), y(point.profit)] as const)
  const line = smoothLine(coords)
  const area = `${line} L ${right} ${bottom} L ${left} ${bottom} Z`
  const last = coords[coords.length - 1]
  const firstMonth = monthly[0]
  const lastMonth = monthly[monthly.length - 1]

  return (
    <div className="flex h-full w-full max-w-[210px] flex-col justify-center gap-2">
      <div className="min-h-0 w-full flex-1">
        <svg viewBox="0 0 200 108" className="h-full w-full" aria-hidden="true">
          <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border)" strokeWidth={1} />
          <path d={area} fill="var(--teal)" fillOpacity={0.14} />
          <path
            d={line}
            fill="none"
            stroke="var(--teal)"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <circle
            cx={last[0]}
            cy={last[1]}
            r={4}
            fill="var(--teal)"
            stroke="var(--tint-teal)"
            strokeWidth={2}
          />
        </svg>
      </div>
      <div className="flex items-center justify-between text-[10px] leading-3.5 font-medium text-muted-foreground">
        <span>{formatMonthShortYear(firstMonth.month)}</span>
        <span>{formatMonthShortYear(lastMonth.month)}</span>
      </div>
    </div>
  )
}

const TONES = {
  indigo: { preview: 'bg-tint-indigo', accent: 'var(--brand)' },
  sky: { preview: 'bg-tint-sky', accent: 'var(--chart-4)' },
  mint: { preview: 'bg-tint-mint', accent: 'var(--positive)' },
  rose: { preview: 'bg-tint-rose', accent: 'var(--negative)' },
  amber: { preview: 'bg-tint-amber', accent: 'var(--warning)' },
  teal: { preview: 'bg-tint-teal', accent: 'var(--teal)' },
} as const

type Tone = keyof typeof TONES

interface InsightStat {
  label: string
  value: string
  tone?: 'positive' | 'negative'
}

interface InsightCardData {
  title: string
  badge: string
  href: string
  tone: Tone
  visual: ReactNode
  stats: InsightStat[]
}

function InsightCard({ title, badge, href, tone, visual, stats }: InsightCardData) {
  const { preview, accent } = TONES[tone]
  return (
    <Link
      href={href}
      className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-panel transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-pop focus-visible:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none @min-[390px]:flex-row"
    >
      <div
        aria-hidden="true"
        className={cn(
          'relative flex h-[168px] w-full shrink-0 items-center justify-center overflow-hidden border-b border-border/60 px-3.5 py-3',
          'transition-colors duration-200 @min-[390px]:h-auto @min-[390px]:w-2/5 @min-[390px]:border-r @min-[390px]:border-b-0',
          preview,
        )}
      >
        {visual}
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-4 @min-[460px]:p-5">
        <span
          className="inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-[3px] text-[10px] leading-4 font-semibold tracking-[0.08em] uppercase"
          style={{ backgroundColor: `color-mix(in oklab, ${accent} 11%, var(--card))`, color: accent }}
        >
          <span className="size-1.5 rounded-full" style={{ backgroundColor: accent }} aria-hidden="true" />
          {badge}
        </span>

        <h3 className="mt-2 font-display text-[17px] leading-6 font-semibold tracking-[-0.015em] text-foreground">
          {title}
        </h3>

        <dl className="mt-3 flex flex-wrap items-start gap-x-5 gap-y-2">
          {stats.map((stat) => (
            <div key={stat.label} className="min-w-0">
              <dt className="text-[10px] leading-4 font-medium tracking-[0.07em] text-muted-foreground uppercase">
                {stat.label}
              </dt>
              <dd
                className={cn(
                  'tnum mt-1 truncate font-display text-[15px] leading-5 font-semibold',
                  stat.tone === 'positive'
                    ? 'text-positive'
                    : stat.tone === 'negative'
                      ? 'text-negative'
                      : 'text-foreground',
                )}
              >
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span
            aria-hidden="true"
            className="grid size-8 place-items-center rounded-lg border border-border text-muted-foreground transition-colors duration-200 group-hover:border-foreground/15 group-hover:text-foreground"
          >
            <Settings2 className="size-4" strokeWidth={1.8} />
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3 py-2 text-[12px] leading-4 font-medium text-background">
            View Details
            <ArrowRight
              className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={2}
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </Link>
  )
}

export function ExecutiveInsights({ className }: { className?: string }) {
  const { filters, view } = useDashboardReady()
  const { totals, previousTotals, monthly, products, hasPrevious } = view
  const threshold = filters.marginThreshold

  const sortedByProfit = [...products].sort((a, b) => b.profit - a.profit)
  const topProduct = sortedByProfit[0] ?? null
  const weakest = products.reduce<ProductRow | null>(
    (min, product) => (!min || product.margin < min.margin ? product : min),
    null,
  )
  const profitPerUnit = totals.units > 0 ? totals.profit / totals.units : 0

  const spreads = divisionMarginSpread(view.rows)
  const widestSpread = spreads.reduce<DivisionMarginSpread | null>(
    (best, spread) =>
      !best || spread.max - spread.min > best.max - best.min ? spread : best,
    null,
  )
  const medians = spreads.map((spread) => spread.median)
  const medianRange =
    medians.length > 0
      ? `${Math.min(...medians).toFixed(0)}–${Math.max(...medians).toFixed(0)}%`
      : '—'

  const pareto = computePareto(products, 'profit')
  const belowThreshold = products.filter((product) => product.belowThreshold)

  const flagged = needsAttention(products)
  const maintainCount = products.filter((product) => product.action === 'Maintain').length

  const profitDelta =
    hasPrevious && previousTotals ? relativeChange(totals.profit, previousTotals.profit) : null
  const lastMonth = monthly[monthly.length - 1] ?? null

  const cards: InsightCardData[] = [
    {
      title: 'Profit Engine',
      badge: 'Profitability',
      href: '/products',
      tone: 'indigo',
      visual: <ProfitEngineVisual products={products} />,
      stats: [
        { label: 'Gross profit', value: formatCurrency(totals.profit) },
        { label: 'Profit / unit', value: formatCurrency(profitPerUnit, { cents: true }) },
      ],
    },
    {
      title: 'Margin Spread',
      badge: 'Distribution',
      href: '/divisions',
      tone: 'sky',
      visual: <MarginSpreadVisual spreads={spreads} threshold={threshold} />,
      stats: [
        {
          label: 'Widest spread',
          value: widestSpread ? `${(widestSpread.max - widestSpread.min).toFixed(0)} pts` : '—',
        },
        { label: 'Median range', value: medianRange },
      ],
    },
    {
      title: 'Concentration',
      badge: 'Concentration',
      href: '/concentration',
      tone: 'mint',
      visual: <ConcentrationVisual pareto={pareto} />,
      stats: [
        { label: 'To reach 80%', value: `${pareto.needed} of ${products.length}` },
        {
          label: 'Top share',
          value: topProduct ? `${topProduct.profitShare.toFixed(1)}%` : '—',
        },
      ],
    },
    {
      title: 'Margin Risk',
      badge: 'Risk',
      href: '/products',
      tone: 'rose',
      visual: (
        <MarginRiskVisual weakest={weakest} threshold={threshold} overallMargin={totals.margin} />
      ),
      stats: [
        {
          label: `Below ${threshold}%`,
          value: `${belowThreshold.length} of ${products.length}`,
        },
        { label: 'Gross margin', value: formatPercent(totals.margin) },
      ],
    },
    {
      title: 'Action Flags',
      badge: 'Actions',
      href: '/cost-margin',
      tone: 'amber',
      visual: <ActionFlagsVisual products={products} />,
      stats: [
        { label: 'Needs review', value: `${flagged.length} of ${products.length}` },
        { label: 'Maintain', value: `${maintainCount} of ${products.length}` },
      ],
    },
    {
      title: 'Momentum',
      badge: 'Trend',
      href: '/trends',
      tone: 'teal',
      visual: <MomentumVisual monthly={monthly} />,
      stats: [
        {
          label: 'Profit change',
          value: profitDelta !== null ? formatSignedPercent(profitDelta) : '—',
          tone:
            profitDelta === null ? undefined : profitDelta >= 0 ? 'positive' : 'negative',
        },
        {
          label: lastMonth ? `Margin · ${formatMonthShort(lastMonth.month)}` : 'Latest margin',
          value: lastMonth ? formatPercent(lastMonth.margin) : '—',
        },
      ],
    },
  ]

  return (
    <section
      aria-labelledby="executive-insights-title"
      className={cn('flex min-w-0 flex-col gap-3', className)}
    >
      <h2
        id="executive-insights-title"
        className="font-display text-[14px] leading-5 font-semibold tracking-[-0.01em] text-foreground"
      >
        Executive Insights
      </h2>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {cards.map((card) => (
          <li key={card.title} className="@container min-w-0">
            <InsightCard {...card} />
          </li>
        ))}
      </ul>
    </section>
  )
}
