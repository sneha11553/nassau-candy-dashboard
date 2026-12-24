'use client'

import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Layers, TriangleAlert, type LucideIcon } from 'lucide-react'
import { useDashboardReady } from '../dashboard-provider'
import { computePareto, needsAttention } from '@/lib/dashboard/metrics'
import { productArt } from '@/lib/dashboard/product-art'
import { formatCurrency, formatPercent } from '@/lib/dashboard/format'
import type { ParetoResult, ProductRow } from '@/lib/dashboard/types'
import { cn } from '@/lib/utils'

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value))
}

function SpotlightCard({
  href,
  visual,
  visualClassName,
  children,
}: {
  href: string
  visual: ReactNode
  visualClassName: string
  children: ReactNode
}) {
  return (
    <Link
      href={href}
      className="group flex h-full min-w-0 overflow-hidden rounded-2xl border border-border bg-card shadow-panel transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-pop focus-visible:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none"
    >
      <div
        aria-hidden="true"
        className={cn(
          'relative flex w-[40%] max-w-[200px] shrink-0 items-center justify-center overflow-hidden border-r border-border/60 p-3 sm:w-[38%]',
          visualClassName,
        )}
      >
        {visual}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4">{children}</div>
    </Link>
  )
}

const BADGE_TONES = {
  positive: 'bg-positive/10 text-positive',
  negative: 'bg-negative/10 text-negative',
  brand: 'bg-brand-tint text-brand',
  warning: 'bg-warning/10 text-warning',
  neutral: 'bg-secondary text-muted-foreground',
} as const

function Badge({
  tone,
  icon: Icon,
  children,
}: {
  tone: keyof typeof BADGE_TONES
  icon?: LucideIcon
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-1.5 py-[3px] text-[10px] leading-4 font-semibold tracking-[0.06em] uppercase',
        BADGE_TONES[tone],
      )}
    >
      {Icon ? (
        <Icon className="size-3" strokeWidth={2} aria-hidden="true" />
      ) : tone === 'neutral' ? null : (
        <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      )}
      {children}
    </span>
  )
}

function ViewDetails() {
  return (
    <div className="mt-auto pt-3">
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px] leading-4 font-semibold text-foreground transition-colors duration-200 group-hover:border-brand/25 group-hover:bg-brand-tint group-hover:text-brand">
        View Details
        <ArrowRight
          className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
          strokeWidth={2}
          aria-hidden="true"
        />
      </span>
    </div>
  )
}

function MetricLabel({ children }: { children: ReactNode }) {
  return (
    <div className="text-[10px] leading-3.5 font-medium tracking-[0.06em] text-muted-foreground uppercase">
      {children}
    </div>
  )
}

function ProductArtwork({ src }: { src: string }) {
  return (
    <Image
      src={src}
      alt=""
      width={320}
      height={240}
      sizes="200px"
      className="h-full w-full scale-[1.08] object-contain mix-blend-multiply transition-transform duration-300 ease-out group-hover:scale-[1.15]"
    />
  )
}

function WeakestVisual({ product, threshold }: { product: ProductRow; threshold: number }) {
  const fill = clampPercent(product.margin)
  const marker = clampPercent(threshold)
  return (
    <div className="relative flex h-full w-full flex-col items-center gap-2">
      <span className="absolute top-0 right-0 grid size-6 place-items-center rounded-full bg-card text-negative shadow-panel ring-1 ring-negative/15">
        <TriangleAlert className="size-3.5" strokeWidth={2} />
      </span>
      <div className="min-h-0 w-full flex-1">
        <ProductArtwork src={productArt(product)} />
      </div>
      <div className="w-full">
        <div className="relative h-1.5 w-full rounded-full bg-card/90">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-negative"
            style={{ width: `${Math.max(2, fill)}%` }}
          />
          <div
            className="absolute -top-1 -bottom-1 w-[2px] rounded-full bg-foreground/35"
            style={{ left: `${marker}%` }}
          />
        </div>
        <div className="mt-1.5 text-center text-[10px] leading-3.5 font-medium text-muted-foreground">
          {`Target ${formatPercent(threshold, 0)}`}
        </div>
      </div>
    </div>
  )
}

function ConcentrationDonut({ pareto }: { pareto: ParetoResult }) {
  const size = 120
  const stroke = 13
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const vital = pareto.points.filter((point) => point.inVitalFew)
  const vitalShare = vital.reduce((sum, point) => sum + point.share, 0)

  const segments = [
    ...vital.map((point, index) => ({
      key: point.name,
      share: point.share,
      color: index % 2 === 0 ? 'var(--brand)' : 'var(--chart-4)',
    })),
    {
      key: 'remainder',
      share: Math.max(0, 100 - vitalShare),
      color: 'color-mix(in oklab, var(--brand) 22%, var(--card))',
    },
  ].filter((segment) => segment.share > 0.001)

  let offset = 0
  const arcs = segments.map((segment) => {
    const length = (segment.share / 100) * circumference
    const dash = Math.max(0.5, length - 2)
    const arc = (
      <circle
        key={segment.key}
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={segment.color}
        strokeWidth={stroke}
        strokeDasharray={`${dash} ${circumference - dash}`}
        strokeDashoffset={-offset}
      />
    )
    offset += length
    return arc
  })

  return (
    <div className="relative aspect-square w-[84%] max-w-[132px]">
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--card)"
          strokeWidth={stroke}
        />
        {arcs}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="tnum font-display text-[24px] leading-7 font-semibold tracking-[-0.02em] text-brand">
          {pareto.needed}
        </span>
        <span className="text-[10px] leading-3.5 font-medium text-muted-foreground">
          {pareto.needed === 1 ? 'product' : 'products'}
        </span>
      </div>
    </div>
  )
}

function FlagGrid({ products, flagged }: { products: ProductRow[]; flagged: ProductRow[] }) {
  const flaggedSet = new Set(flagged.map((product) => product.name))
  const criticalCount = flagged.filter(
    (product) => product.action === 'Discontinuation Review',
  ).length
  const watchCount = flagged.length - criticalCount

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <div className="grid w-full max-w-[136px] grid-cols-5 gap-1 rounded-xl bg-card/80 p-2 shadow-panel ring-1 ring-warning/10 sm:gap-1.5 sm:p-2.5">
        {products.map((product) => {
          const isFlagged = flaggedSet.has(product.name)
          const critical = product.action === 'Discontinuation Review'
          return (
            <span
              key={product.name}
              className={cn(
                'aspect-square rounded-[4px]',
                !isFlagged && 'bg-secondary',
                isFlagged && (critical ? 'bg-negative' : 'bg-warning'),
              )}
            />
          )
        })}
      </div>
      {flagged.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[9.5px] leading-3 font-medium text-muted-foreground sm:gap-x-3 sm:text-[10px] sm:leading-3.5">
          {criticalCount > 0 && (
            <span className="inline-flex items-center gap-1">
              <span className="size-1.5 rounded-[2px] bg-negative" />
              Critical
            </span>
          )}
          {watchCount > 0 && (
            <span className="inline-flex items-center gap-1">
              <span className="size-1.5 rounded-[2px] bg-warning" />
              To watch
            </span>
          )}
        </div>
      )}
    </div>
  )
}

export function Highlights({ className }: { className?: string }) {
  const { filters, view } = useDashboardReady()
  const { products } = view
  if (products.length === 0) return null

  const threshold = filters.marginThreshold
  const top = products.reduce((best, product) => (product.profit > best.profit ? product : best))
  const weakest = products.reduce((min, product) =>
    product.margin < min.margin ? product : min,
  )
  const profitPareto = computePareto(products, 'profit')
  const flagged = needsAttention(products)
  const criticalCount = flagged.filter(
    (product) => product.action === 'Discontinuation Review',
  ).length
  const watchCount = flagged.length - criticalCount
  const flaggedSummary = [
    criticalCount > 0 ? `${criticalCount} critical` : null,
    watchCount > 0 ? `${watchCount} to watch` : null,
  ]
    .filter(Boolean)
    .join(' · ')
  const productsNoun = products.length === 1 ? 'product' : 'products'
  const marginGap = threshold - weakest.margin

  return (
    <div className={cn('grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2', className)}>
      <SpotlightCard
        href="/products"
        visual={<ProductArtwork src={productArt(top)} />}
        visualClassName="bg-tint-mint"
      >
        <div className="flex flex-wrap items-center gap-1">
          <Badge tone="positive">Top Performer</Badge>
          <Badge tone="neutral">{top.division}</Badge>
        </div>
        <h3 className="mt-2 line-clamp-2 font-display text-[14px] leading-5 font-semibold tracking-[-0.01em] text-foreground">
          {top.name}
        </h3>
        <div className="mt-2">
          <MetricLabel>Gross profit</MetricLabel>
          <div className="tnum font-display text-[25px] leading-8 font-semibold tracking-[-0.02em] text-foreground">
            {formatCurrency(top.profit)}
          </div>
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] leading-4">
          <span className="tnum font-semibold text-positive">{formatPercent(top.margin)}</span>
          <span className="text-muted-foreground">profit margin</span>
        </div>
        <ViewDetails />
      </SpotlightCard>

      <SpotlightCard
        href="/cost-margin"
        visual={<WeakestVisual product={weakest} threshold={threshold} />}
        visualClassName="bg-tint-rose"
      >
        <div className="flex flex-wrap items-center gap-1">
          <Badge tone="negative">Low Margin</Badge>
          <Badge tone="neutral">{weakest.division}</Badge>
        </div>
        <h3 className="mt-2 line-clamp-2 font-display text-[14px] leading-5 font-semibold tracking-[-0.01em] text-foreground">
          {weakest.name}
        </h3>
        <div className="mt-2">
          <MetricLabel>Gross margin</MetricLabel>
          <div className="tnum font-display text-[25px] leading-8 font-semibold tracking-[-0.02em] text-negative">
            {formatPercent(weakest.margin)}
          </div>
        </div>
        <div className="mt-0.5 text-[11.5px] leading-4">
          {marginGap > 0 ? (
            <>
              <span className="tnum font-semibold text-negative">{`${marginGap.toFixed(1)} pts`}</span>
              <span className="text-muted-foreground">{` below ${formatPercent(threshold, 0)} target`}</span>
            </>
          ) : (
            <span className="text-muted-foreground">
              {`All products above ${formatPercent(threshold, 0)} target`}
            </span>
          )}
        </div>
        <ViewDetails />
      </SpotlightCard>

      <SpotlightCard
        href="/concentration"
        visual={<ConcentrationDonut pareto={profitPareto} />}
        visualClassName="bg-tint-indigo"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="brand">Profit concentration</Badge>
        </div>
        <div className="mt-2">
          <div className="tnum font-display text-[28px] leading-9 font-semibold tracking-[-0.02em] text-brand">
            {formatPercent(profitPareto.threshold, 0)}
          </div>
          <div className="text-[12.5px] leading-4 font-semibold text-foreground/80">
            of total profit
          </div>
        </div>
        <div className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-lg bg-brand-tint px-2 py-1 text-[11px] leading-4 font-semibold text-brand">
          <Layers className="size-3.5" strokeWidth={2} aria-hidden="true" />
          <span className="tnum">{`${profitPareto.needed} of ${products.length} ${productsNoun}`}</span>
        </div>
        <ViewDetails />
      </SpotlightCard>

      <SpotlightCard
        href="/products"
        visual={<FlagGrid products={products} flagged={flagged} />}
        visualClassName="bg-tint-amber"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="warning" icon={TriangleAlert}>
            Needs attention
          </Badge>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="tnum font-display text-[28px] leading-9 font-semibold tracking-[-0.02em] text-warning">
            {flagged.length}
          </span>
          <span className="text-[12px] leading-4 font-semibold text-muted-foreground">
            {`of ${products.length}`}
          </span>
        </div>
        <div className="text-[12.5px] leading-4 font-semibold text-foreground/80">
          {`${productsNoun} flagged`}
        </div>
        {flagged.length > 0 ? (
          <div className="mt-2 inline-flex w-fit items-center rounded-lg bg-warning/10 px-2 py-1 text-[11px] leading-4 font-semibold text-warning">
            {flaggedSummary}
          </div>
        ) : (
          <div className="mt-2 inline-flex w-fit items-center rounded-lg bg-positive/10 px-2 py-1 text-[11px] leading-4 font-semibold text-positive">
            All products on track
          </div>
        )}
        <ViewDetails />
      </SpotlightCard>
    </div>
  )
}
