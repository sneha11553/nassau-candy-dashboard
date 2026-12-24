'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Coins, Percent, Receipt, Wallet } from 'lucide-react'
import { useDashboardReady } from '../dashboard-provider'
import { FilterPanel } from '../filter-controls'
import { beginNavigation } from '../navigation-progress'
import { NoDataState } from '../no-data'
import { FloatingKpi } from './floating-kpi'
import { IsometricStage, StageBadge } from '../three/isometric-stage'
import {
  CampusScene,
  type CampusEntity,
  type CampusRoad,
  type Signal,
} from '../three/campus-scene'
import type { StructureVariant } from '../three/structures'
import {
  divisionSummary,
  needsAttention,
  relativeChange,
} from '@/lib/dashboard/metrics'
import {
  formatCurrency,
  formatDateRange,
  formatNumber,
  formatPercent,
} from '@/lib/dashboard/format'
import { cn } from '@/lib/utils'

const HQ_POSITION: [number, number] = [-1.5, -2.5]
const WAREHOUSE_POSITION: [number, number] = [4.2, -6.2]
const DEPOT_POSITION: [number, number] = [1.4, 5.2]
const TOWER_POSITION: [number, number] = [6.6, 4.2]

const DIVISION_SLOTS: Record<
  string,
  { position: [number, number]; width: number; depth: number }
> = {
  Chocolate: { position: [-6.2, 2.2], width: 3.4, depth: 2.9 },
  Sugar: { position: [5.0, -2.2], width: 3.0, depth: 2.5 },
  Other: { position: [-7.0, -2.0], width: 3.0, depth: 2.6 },
}

/** Each division is built as the facility that makes its products. */
const DIVISION_FACILITY: Record<string, { variant: StructureVariant; short: string }> = {
  Chocolate: { variant: 'chocolate', short: 'Chocolate plant' },
  Sugar: { variant: 'sugar', short: 'Sugar refinery' },
  Other: { variant: 'packaging', short: 'Packaging facility' },
}

function sqrtHeight(value: number, max: number, min: number, maxHeight: number): number {
  if (max <= 0 || value <= 0) return min
  return min + (maxHeight - min) * Math.sqrt(Math.min(1, value / max))
}

function marginSignal(margin: number, threshold: number): Signal {
  if (margin >= threshold) return 'positive'
  if (margin >= threshold - 10) return 'warning'
  return 'negative'
}

const SIGNAL_TEXT: Record<Signal, string> = {
  positive: 'At or above threshold',
  warning: 'Within 10 points below threshold',
  negative: 'More than 10 points below threshold',
}

function MappingNote({ threshold }: { threshold: number }) {
  return (
    <div className="rounded-lg border border-border bg-card px-4 py-3 text-[11.5px] leading-4 text-muted-foreground">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-2 rounded-[3px] bg-[var(--chart-1)]"
            aria-hidden="true"
          />
          Chocolate
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-2 rounded-[3px] bg-[var(--chart-5)]"
            aria-hidden="true"
          />
          Sugar
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-2 rounded-[3px] bg-[var(--chart-4)]"
            aria-hidden="true"
          />
          Other
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-positive" aria-hidden="true" />
          Beacon: margin ≥ {threshold}%
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-warning" aria-hidden="true" />
          Within 10 pts below
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-negative" aria-hidden="true" />
          More than 10 pts below
        </span>
      </div>
    </div>
  )
}

export function CommandCenter() {
  const { meta, filters, view } = useDashboardReady()
  const router = useRouter()
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const { totals, previousTotals: prev, monthly, products, hasPrevious } = view
  const threshold = filters.marginThreshold

  const divisions = useMemo(() => divisionSummary(products), [products])
  const flagged = useMemo(() => needsAttention(products), [products])

  const entities = useMemo<CampusEntity[]>(() => {
    const list: CampusEntity[] = []
    const maxRevenue = totals.revenue

    list.push({
      id: 'hq',
      name: 'Nassau Candy HQ',
      subtitle: 'Main factory · entire business in scope',
      href: '/trends',
      kind: 'factory',
      variant: 'production',
      position: [HQ_POSITION[0], 0, HQ_POSITION[1]],
      width: 4.4,
      depth: 3.4,
      height: sqrtHeight(totals.revenue, maxRevenue, 1.2, 4.6),
      tone: 'primary',
      signal: marginSignal(totals.margin, threshold),
      metrics: [
        { label: 'Revenue', value: formatCurrency(totals.revenue) },
        { label: 'Gross profit', value: formatCurrency(totals.profit) },
        { label: 'Margin', value: formatPercent(totals.margin) },
        { label: 'Order lines', value: formatNumber(totals.orderLines) },
      ],
    })

    for (const division of divisions) {
      const slot = DIVISION_SLOTS[division.name]
      if (!slot) continue
      const facility = DIVISION_FACILITY[division.name]
      list.push({
        id: `division-${division.name}`,
        name: `${division.name} division`,
        subtitle: `${division.products} ${division.products === 1 ? 'product' : 'products'} in scope`,
        href: '/divisions',
        kind: 'factory',
        variant: facility?.variant ?? 'production',
        position: [slot.position[0], 0, slot.position[1]],
        width: slot.width,
        depth: slot.depth,
        height: sqrtHeight(division.sales, maxRevenue, 1.0, 4.4),
        division: division.name,
        signal: marginSignal(division.margin, threshold),
        metrics: [
          { label: 'Revenue', value: formatCurrency(division.sales) },
          { label: 'Gross profit', value: formatCurrency(division.profit) },
          { label: 'Margin', value: formatPercent(division.margin) },
          { label: 'Profit share', value: formatPercent(division.profitShare) },
        ],
      })
    }

    list.push({
      id: 'warehouse',
      name: 'Product warehouse',
      subtitle: 'Finished goods across the product range',
      href: '/products',
      kind: 'warehouse',
      position: [WAREHOUSE_POSITION[0], 0, WAREHOUSE_POSITION[1]],
      width: 3.4,
      depth: 2.6,
      height: 1.2 + 1.8 * Math.sqrt(totals.productCount / Math.max(1, meta.products.length)),
      tone: 'primary',
      signal: marginSignal(totals.margin, threshold),
      metrics: [
        {
          label: 'Products',
          value: `${totals.productCount} of ${meta.products.length}`,
        },
        { label: 'Units sold', value: formatNumber(totals.units) },
        { label: 'Revenue', value: formatCurrency(totals.revenue) },
        { label: 'Margin', value: formatPercent(totals.margin) },
      ],
    })

    list.push({
      id: 'depot',
      name: 'Distribution centre',
      subtitle: 'Order fulfilment across the selected period',
      href: '/concentration',
      kind: 'depot',
      position: [DEPOT_POSITION[0], 0, DEPOT_POSITION[1]],
      width: 3.6,
      depth: 2.4,
      height: 1.1 + 1.4 * Math.sqrt(totals.orderLines / Math.max(1, meta.rowCount)),
      tone: 'secondary',
      signal: marginSignal(totals.margin, threshold),
      metrics: [
        { label: 'Order lines', value: formatNumber(totals.orderLines) },
        { label: 'Revenue', value: formatCurrency(totals.revenue) },
        { label: 'Cost', value: formatCurrency(totals.cost) },
        { label: 'Factories', value: String(meta.factories.length) },
      ],
    })

    list.push({
      id: 'tower',
      name: 'Analytics tower',
      subtitle: 'Margin, cost structure and risk flags',
      href: '/cost-margin',
      kind: 'tower',
      position: [TOWER_POSITION[0], 0, TOWER_POSITION[1]],
      width: 2.1,
      depth: 2.1,
      height: 1.7 + 2.5 * Math.min(1, Math.max(0, totals.margin / 100)),
      tone: 'secondary',
      signal: marginSignal(totals.margin, threshold),
      metrics: [
        { label: 'Gross margin', value: formatPercent(totals.margin) },
        { label: 'Cost ratio', value: formatPercent(totals.revenue > 0 ? (totals.cost / totals.revenue) * 100 : 0) },
        { label: 'Flagged', value: `${flagged.length} products` },
        { label: 'Threshold', value: `${threshold}%` },
      ],
    })

    return list
  }, [divisions, flagged.length, meta.factories.length, meta.products.length, meta.rowCount, threshold, totals])

  const roads = useMemo<CampusRoad[]>(
    () =>
      entities
        .filter((entity) => entity.id !== 'hq')
        .map((entity) => ({
          from: HQ_POSITION,
          to: [entity.position[0], entity.position[2]] as [number, number],
        })),
    [entities],
  )

  if (view.rows.length === 0) return <NoDataState />

  const hovered = entities.find((entity) => entity.id === hoveredId) ?? null

  const deltaLabel = hasPrevious ? 'vs prior period' : undefined
  const revenueDelta = prev ? relativeChange(totals.revenue, prev.revenue) : undefined
  const costDelta = prev ? relativeChange(totals.cost, prev.cost) : undefined
  const profitDelta = prev ? relativeChange(totals.profit, prev.profit) : undefined
  const marginDelta = prev ? totals.margin - prev.margin : undefined

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section aria-label="3D profit intelligence command center" className="flex min-w-0 flex-col gap-3">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[240px_minmax(0,1fr)] md:items-start">
          <FilterPanel />
          <div className="grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4">
            <FloatingKpi
              label="Total revenue"
              value={totals.revenue}
              format="currency"
              icon={Wallet}
              href="/trends"
              hint={`${formatNumber(totals.orderLines)} order lines · ${totals.productCount} products`}
              delta={hasPrevious ? revenueDelta : undefined}
              deltaLabel={deltaLabel}
              monthly={monthly}
              sparkKey="sales"
              sparkColor="var(--chart-1)"
            />
            <FloatingKpi
              label="Total cost"
              value={totals.cost}
              format="currency"
              icon={Receipt}
              href="/cost-margin"
              goodWhenUp={false}
              hint={`${formatPercent(totals.revenue > 0 ? (totals.cost / totals.revenue) * 100 : 0)} of revenue`}
              delta={hasPrevious ? costDelta : undefined}
              deltaLabel={deltaLabel}
              monthly={monthly}
              sparkKey="cost"
              sparkColor="var(--chart-4)"
            />
            <FloatingKpi
              label="Gross profit"
              value={totals.profit}
              format="currency"
              icon={Coins}
              href="/concentration"
              hint={`${formatCurrency(totals.units > 0 ? totals.profit / totals.units : 0, { cents: true })} per unit`}
              delta={hasPrevious ? profitDelta : undefined}
              deltaLabel={deltaLabel}
              monthly={monthly}
              sparkKey="profit"
              sparkColor="var(--chart-2)"
            />
            <FloatingKpi
              label="Gross profit margin"
              value={totals.margin}
              format="percent"
              icon={Percent}
              href="/products"
              hint={`Margin threshold set at ${threshold}%`}
              delta={hasPrevious ? marginDelta : undefined}
              deltaKind="points"
              deltaLabel={deltaLabel}
              monthly={monthly}
              sparkKey="margin"
              sparkColor="var(--chart-1)"
            />
          </div>
        </div>

        <IsometricStage
            ariaLabel={`Isometric 3D map of Nassau Candy for ${formatDateRange(filters.from, filters.to)}: ${entities
              .map((entity) => `${entity.name} (${entity.metrics[0].value} ${entity.metrics[0].label})`)
              .join(', ')}.`}
            className="xl:shadow-panel"
            heightClass="h-[clamp(380px,46vh,560px)]"
            frame={[31, 22]}
            zoomScale={1}
            target={[0, 1.4, 0]}
            badge={
              <StageBadge>
                <span
                  className="size-1.5 rounded-full bg-positive"
                  aria-hidden="true"
                />
                Live 3D campus
              </StageBadge>
            }
            overlay={
              hovered ? (
                <div className="glass-card absolute bottom-16 left-3 z-20 w-[236px] rounded-xl p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                      {hovered.division
                        ? (DIVISION_FACILITY[hovered.division]?.short ?? 'Division factory')
                        : hovered.kind === 'factory'
                          ? 'Main factory'
                          : hovered.kind === 'warehouse'
                            ? 'Product warehouse'
                            : hovered.kind === 'depot'
                              ? 'Distribution centre'
                              : 'Analytics tower'}
                    </span>
                    <span
                      className={cn(
                        'size-2 rounded-full',
                        hovered.signal === 'positive'
                          ? 'bg-positive'
                          : hovered.signal === 'warning'
                            ? 'bg-warning'
                            : 'bg-negative',
                      )}
                      title={SIGNAL_TEXT[hovered.signal]}
                    />
                  </div>
                  <div className="mt-0.5 font-display text-[14px] leading-5 font-semibold text-foreground">
                    {hovered.name}
                  </div>
                  <div className="text-[11.5px] leading-4 text-muted-foreground">
                    {hovered.subtitle}
                  </div>
                  <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2">
                    {hovered.metrics.map((metric) => (
                      <div key={metric.label} className="min-w-0">
                        <dt className="truncate text-[10.5px] leading-4 text-muted-foreground">
                          {metric.label}
                        </dt>
                        <dd className="tnum truncate text-[12.5px] leading-5 font-semibold text-foreground">
                          {metric.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : null
            }
          >
            <CampusScene
              entities={entities}
              roads={roads}
              hoveredId={hoveredId}
              onHover={setHoveredId}
              onSelect={(entity) => {
                beginNavigation()
                router.push(entity.href)
              }}
            />
        </IsometricStage>

        <MappingNote threshold={threshold} />

        <ul className="sr-only" aria-label="Campus structures">
          {entities.map((entity) => (
            <li key={entity.id}>
              <Link href={entity.href}>{entity.name}</Link>
            </li>
          ))}
        </ul>
      </section>

    </div>
  )
}


