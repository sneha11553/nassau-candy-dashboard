'use client'

import { useState } from 'react'
import { Activity, CalendarDays } from 'lucide-react'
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
import { ComparisonChart, type ComparisonMetric } from './comparison-chart'
import { MarginTrendChart } from './margin-trend-chart'
import { TrendTimeline } from './trend-timeline'
import { VolatilityChart } from './volatility-chart'
import { RevenueProfitTrend } from '../overview/revenue-profit-trend'
import { Panel } from '../ui/panel'
import { Segmented } from '../ui/segmented'
import { computeComparison, relativeChange } from '@/lib/dashboard/metrics'
import {
  formatCurrency,
  formatDateRange,
  formatMonthLong,
  formatPercent,
  formatPoints,
  formatSignedPercent,
} from '@/lib/dashboard/format'
import { cn } from '@/lib/utils'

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

export function TrendsPage() {
  const { filters, view } = useDashboardReady()
  const [metric, setMetric] = useState<ComparisonMetric>('profit')

  if (view.rows.length === 0) return <NoDataState />

  const comparison = computeComparison(
    view.rows,
    view.previousRows,
    { from: filters.from, to: filters.to },
    view.previousRange,
  )
  const monthlyByMonth = new Map(view.monthly.map((point) => [point.month, point]))
  const hasVolatility = view.products.some((product) => product.marginVolatility > 0.0001)
  const prev = view.previousTotals
  const priorColor =
    metric === 'margin'
      ? 'var(--chart-4)'
      : 'color-mix(in oklab, var(--chart-1) 28%, var(--card))'

  return (
    <div className="flex flex-col gap-4">
      <TrendTimeline />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <Panel
          className="md:col-span-7"
          title="Revenue and gross profit over time"
          action={
            <div className="flex items-center gap-3">
              <LegendDot color="var(--chart-1)" label="Revenue" />
              <LegendDot color="var(--chart-2)" label="Gross profit" />
            </div>
          }
        >
          {view.monthly.length === 0 ? (
            <p className="py-20 text-center text-[13px] text-muted-foreground">
              No monthly data for this selection.
            </p>
          ) : (
            <RevenueProfitTrend data={view.monthly} height={300} />
          )}
        </Panel>

        <Panel
          className="md:col-span-5"
          title="Gross margin trend"
        >
          {view.monthly.length === 0 ? (
            <p className="py-20 text-center text-[13px] text-muted-foreground">
              No monthly data for this selection.
            </p>
          ) : (
            <MarginTrendChart monthly={view.monthly} threshold={filters.marginThreshold} />
          )}
        </Panel>
      </div>

      <Panel
        title="Current period vs prior period"
        action={
          <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
            {comparison.hasPrevious && (
              <div className="flex items-center gap-3">
                <LegendDot color={priorColor} label="Prior period" />
                <LegendDot color="var(--chart-1)" label="Current period" />
              </div>
            )}
            <Segmented
              ariaLabel="Comparison metric"
              value={metric}
              onChange={setMetric}
              options={[
                { value: 'revenue', label: 'Revenue' },
                { value: 'profit', label: 'Profit' },
                { value: 'margin', label: 'Margin' },
              ]}
            />
          </div>
        }
        footer={
          prev
            ? `Against the prior period: revenue ${formatSignedPercent(relativeChange(view.totals.revenue, prev.revenue) ?? 0)} · gross profit ${formatSignedPercent(relativeChange(view.totals.profit, prev.profit) ?? 0)} · gross margin ${formatPoints(view.totals.margin - prev.margin)}`
            : undefined
        }
      >
        {comparison.hasPrevious ? (
          <ComparisonChart months={comparison.months} metric={metric} />
        ) : (
          <div className="flex flex-col items-start gap-2 rounded-lg border border-dashed border-border bg-background/60 p-5">
            <span className="grid size-9 place-items-center rounded-lg bg-brand-tint text-brand">
              <CalendarDays className="size-4" strokeWidth={1.9} aria-hidden="true" />
            </span>
            <div className="text-[13px] leading-5 font-medium text-foreground">
              No prior period available for this range
            </div>
          </div>
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <Panel
          className="md:col-span-8"
          title="Monthly detail"
          bodyClassName="px-0 pb-0"
          footer={`${comparison.months.length} ${comparison.months.length === 1 ? 'month' : 'months'} in view · ${formatDateRange(filters.from, filters.to)}`}
        >
          <div className="thin-scrollbar max-h-[600px] overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="sticky top-0 z-10 bg-card text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                    Month
                  </TableHead>
                  <TableHead className="sticky top-0 z-10 bg-card text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                    Revenue
                  </TableHead>
                  <TableHead className="sticky top-0 z-10 hidden bg-card text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase sm:table-cell">
                    Cost
                  </TableHead>
                  <TableHead className="sticky top-0 z-10 bg-card text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                    Gross profit
                  </TableHead>
                  <TableHead className="sticky top-0 z-10 bg-card text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                    Margin
                  </TableHead>
                  {comparison.hasPrevious && (
                    <>
                      <TableHead className="sticky top-0 z-10 hidden bg-card text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase lg:table-cell">
                        Prior revenue
                      </TableHead>
                      <TableHead className="sticky top-0 z-10 hidden bg-card text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase lg:table-cell">
                        Prior profit
                      </TableHead>
                      <TableHead className="sticky top-0 z-10 hidden bg-card text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase lg:table-cell">
                        Prior margin
                      </TableHead>
                    </>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {comparison.months.map((row) => {
                  const cost = monthlyByMonth.get(row.month)?.cost ?? 0
                  return (
                    <TableRow key={row.month} className="border-border/80 hover:bg-muted/60">
                      <TableCell className="py-2.5 text-[12.5px] leading-5 font-medium whitespace-nowrap text-foreground">
                        {formatMonthLong(row.month)}
                      </TableCell>
                      <TableCell className="tnum py-2.5 text-right text-[12.5px] whitespace-nowrap text-foreground">
                        {formatCurrency(row.currentSales)}
                      </TableCell>
                      <TableCell className="tnum hidden py-2.5 text-right text-[12.5px] whitespace-nowrap text-muted-foreground sm:table-cell">
                        {formatCurrency(cost)}
                      </TableCell>
                      <TableCell className="tnum py-2.5 text-right text-[12.5px] font-medium whitespace-nowrap text-foreground">
                        {formatCurrency(row.currentProfit)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          'tnum py-2.5 text-right text-[12.5px] whitespace-nowrap',
                          row.currentMargin < filters.marginThreshold
                            ? 'font-medium text-negative'
                            : 'text-foreground',
                        )}
                      >
                        {formatPercent(row.currentMargin)}
                      </TableCell>
                      {comparison.hasPrevious && (
                        <>
                          <TableCell className="tnum hidden py-2.5 text-right text-[12.5px] whitespace-nowrap text-muted-foreground lg:table-cell">
                            {row.previousSales == null
                              ? '—'
                              : formatCurrency(row.previousSales)}
                          </TableCell>
                          <TableCell className="tnum hidden py-2.5 text-right text-[12.5px] whitespace-nowrap text-muted-foreground lg:table-cell">
                            {row.previousProfit == null
                              ? '—'
                              : formatCurrency(row.previousProfit)}
                          </TableCell>
                          <TableCell className="tnum hidden py-2.5 text-right text-[12.5px] whitespace-nowrap text-muted-foreground lg:table-cell">
                            {row.previousMargin == null
                              ? '—'
                              : formatPercent(row.previousMargin)}
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </Panel>

        <Panel
          className="md:col-span-4"
          title="Margin volatility by product"
        >
          {hasVolatility ? (
            <VolatilityChart products={view.products} />
          ) : (
            <div className="flex flex-col items-start gap-2 rounded-lg border border-dashed border-border bg-background/60 p-4">
              <span className="grid size-9 place-items-center rounded-lg bg-brand-tint text-brand">
                <Activity className="size-4" strokeWidth={1.9} aria-hidden="true" />
              </span>
              <div className="text-[13px] leading-5 font-medium text-foreground">
                0.0 pts volatility across all {view.products.length} products
              </div>
            </div>
          )}
        </Panel>
      </div>
    </div>
  )
}
