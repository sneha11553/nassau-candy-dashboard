'use client'

import { useState } from 'react'
import { ChartColumnBig, Target, Wallet } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDashboardReady } from '../dashboard-provider'
import { NoDataState } from '../no-data'
import { useQualityReport } from '../use-quality-report'
import { FactoryFootprint } from './factory-footprint'
import { GeographyChart } from './geography-chart'
import { ParetoChart } from './pareto-chart'
import { ParetoScene } from './pareto-scene'
import { KpiCard } from '../ui/kpi-card'
import { Panel } from '../ui/panel'
import { Segmented } from '../ui/segmented'
import { StatusBadge } from '../ui/status-badge'
import {
  computeFactorySummary,
  computeGeography,
  computePareto,
} from '@/lib/dashboard/metrics'
import {
  formatCompactCurrency,
  formatCurrency,
  formatPercent,
} from '@/lib/dashboard/format'

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
      <span
        className="size-2 rounded-[3px]"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      {label}
    </span>
  )
}

export function ConcentrationPage() {
  const { filters, view, meta } = useDashboardReady()
  const { report } = useQualityReport()
  const [metric, setMetric] = useState<'profit' | 'sales'>('profit')
  const [geoType, setGeoType] = useState<'region' | 'state'>('region')

  if (view.rows.length === 0) return <NoDataState />

  const products = view.products
  const profitPareto = computePareto(products, 'profit')
  const revenuePareto = computePareto(products, 'sales')
  const activePareto = metric === 'profit' ? profitPareto : revenuePareto
  const topProduct = [...products].sort((a, b) => b.profit - a.profit)[0]
  const geography = computeGeography(view.rows, geoType)
  const factories = computeFactorySummary(view.rows)
  const profitPoints = profitPareto.points
  const metricLabel = metric === 'profit' ? 'Profit' : 'Revenue'

  return (
    <div className="flex flex-col gap-4">
      <ParetoScene
        metric={metric}
        onMetricChange={setMetric}
        threshold={filters.marginThreshold}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          label="Products for 80% of profit"
          value={`${profitPareto.needed} of ${products.length}`}
          icon={Target}
          hint={`Top ${profitPareto.needed} products deliver ${formatPercent(profitPareto.points[profitPareto.needed - 1]?.cumulative ?? 100)} of gross profit`}
        />
        <KpiCard
          label="Products for 80% of revenue"
          value={`${revenuePareto.needed} of ${products.length}`}
          icon={Wallet}
          hint={`Top ${revenuePareto.needed} products deliver ${formatPercent(revenuePareto.points[revenuePareto.needed - 1]?.cumulative ?? 100)} of revenue`}
        />
        <KpiCard
          label="Top product's share of profit"
          value={formatPercent(topProduct.profitShare)}
          icon={ChartColumnBig}
          hint={`${topProduct.name} · ${formatCompactCurrency(topProduct.profit)} gross profit`}
        />
      </div>

      <Panel
        title="Pareto analysis"
        action={
          <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <LegendDot color="var(--chart-1)" label={metricLabel} />
              <LegendDot color="var(--chart-4)" label="Cumulative share" />
            </div>
            <Segmented
              ariaLabel="Pareto metric"
              value={metric}
              onChange={setMetric}
              options={[
                { value: 'profit', label: 'Profit' },
                { value: 'sales', label: 'Revenue' },
              ]}
            />
          </div>
        }
      >
        <ParetoChart pareto={activePareto} metric={metric} />
      </Panel>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel
          className="xl:col-span-8"
          title="Top contributing products"
          bodyClassName="px-0 pb-0"
        >
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="h-9 w-10 text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                  #
                </TableHead>
                <TableHead className="h-9 text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                  Product
                </TableHead>
                <TableHead className="h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                  Gross profit
                </TableHead>
                <TableHead className="h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                  Share
                </TableHead>
                <TableHead className="hidden h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase sm:table-cell">
                  Cumulative
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {profitPoints.map((point) => (
                <TableRow
                  key={point.name}
                  className="border-border/80 hover:bg-muted/60"
                >
                  <TableCell className="tnum py-2.5 text-[12px] text-muted-foreground">
                    {point.rank}
                  </TableCell>
                  <TableCell className="py-2.5">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-[12.5px] leading-5 font-medium text-foreground">
                        {point.name}
                      </span>
                      {point.inVitalFew && (
                        <StatusBadge tone="brand">Vital few</StatusBadge>
                      )}
                    </span>
                    <span className="mt-0.5 block text-[11.5px] leading-4 text-muted-foreground">
                      {point.division}
                    </span>
                  </TableCell>
                  <TableCell className="tnum py-2.5 text-right text-[12.5px] whitespace-nowrap text-foreground">
                    {formatCurrency(point.value)}
                  </TableCell>
                  <TableCell className="py-2.5">
                    <div className="flex flex-col items-end gap-1">
                      <span className="tnum text-[12.5px] leading-5 text-foreground">
                        {formatPercent(point.share)}
                      </span>
                      <div className="h-1 w-16 overflow-hidden rounded-full bg-muted">
                        <div
                          className={
                            point.inVitalFew
                              ? 'h-full rounded-full bg-primary'
                              : 'h-full rounded-full bg-primary/30'
                          }
                          style={{ width: `${Math.max(2, Math.min(100, point.share))}%` }}
                        />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="tnum hidden py-2.5 text-right text-[12.5px] whitespace-nowrap text-muted-foreground sm:table-cell">
                    {formatPercent(point.cumulative)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>

        <Panel
          className="xl:col-span-4"
          title="Geographic dependency"
          action={
            <Segmented
              ariaLabel="Geography level"
              value={geoType}
              onChange={setGeoType}
              options={[
                { value: 'region', label: 'Region' },
                { value: 'state', label: 'State' },
              ]}
            />
          }
        >
          <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
            <LegendDot color="var(--chart-1)" label="Within limit" />
            <LegendDot color="var(--chart-3)" label="Over-dependent" />
          </div>
          <GeographyChart
            rows={geography.rows}
            threshold={geography.threshold}
            geoType={geoType}
          />
          {geoType === 'state' && geography.rows.length > 10 && (
            <p className="mt-2 text-[11.5px] leading-4 text-muted-foreground">
              Top 10 of {geography.rows.length} states and provinces by profit share.
            </p>
          )}

          <div className="mt-4 border-t border-border pt-3">
            <div className="label-caps">Over-dependency watch</div>
            {geography.rows.some((row) => row.flagged) ? (
              <ul className="mt-2 flex flex-col gap-2">
                {geography.rows
                  .filter((row) => row.flagged)
                  .map((row) => (
                    <li
                      key={row.name}
                      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12.5px] leading-5"
                    >
                      <span className="flex items-center gap-2 text-foreground">
                        <span
                          className="size-1.5 shrink-0 rounded-full bg-negative"
                          aria-hidden="true"
                        />
                        {row.name}
                      </span>
                      <span className="tnum text-[11.5px] leading-4 text-muted-foreground">
                        Revenue {formatPercent(row.salesShare)} · Profit{' '}
                        {formatPercent(row.profitShare)} · limit {geography.threshold}%
                      </span>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                No {geoType === 'region' ? 'region' : 'state'} exceeds the{' '}
                {geography.threshold}% share limit in this selection.
              </p>
            )}
          </div>
        </Panel>
      </div>

      <Panel title="Factory footprint">
        <FactoryFootprint factories={factories} report={report} products={meta.products} />
      </Panel>
    </div>
  )
}
