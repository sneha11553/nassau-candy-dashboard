'use client'

import { useState } from 'react'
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
import { CostMarginScene } from './cost-margin-scene'
import { CostMarginScatter, type ScatterAxis } from './cost-margin-scatter'
import { EmptyState } from '../ui/empty-state'
import { Panel } from '../ui/panel'
import { Segmented } from '../ui/segmented'
import { ActionBadge, SEGMENT_LABELS } from '../ui/status-badge'
import { ACTION_COLORS, ACTION_ORDER } from '@/lib/dashboard/colors'
import { needsAttention, segmentSummary } from '@/lib/dashboard/metrics'
import {
  formatCurrency,
  formatPercent,
} from '@/lib/dashboard/format'
import type { Segment } from '@/lib/dashboard/types'

const SEGMENT_COLORS: Record<Segment, string> = {
  'High-profit/High-margin': 'var(--chart-1)',
  'High-sales/Low-margin': 'var(--chart-5)',
  'Low-sales/Low-profit': 'var(--chart-3)',
  Other: 'var(--chart-4)',
}

export function CostMarginPage() {
  const { filters, view } = useDashboardReady()
  const [axis, setAxis] = useState<ScatterAxis>('ratio')

  if (view.rows.length === 0) return <NoDataState />

  const products = view.products
  const flagged = needsAttention(products)
  const segments = segmentSummary(products)
  const actionCounts = ACTION_ORDER.map((action) => ({
    action,
    count: products.filter((product) => product.action === action).length,
  })).filter((entry) => entry.count > 0)

  return (
    <div className="flex flex-col gap-4">
      <CostMarginScene axis={axis} threshold={filters.marginThreshold} />

      <Panel
        title="Cost vs margin by product"
        action={
          <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {actionCounts.map(({ action, count }) => (
                <span
                  key={action}
                  className="inline-flex items-center gap-1.5 text-[11.5px] leading-4 text-muted-foreground"
                >
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: ACTION_COLORS[action] }}
                    aria-hidden="true"
                  />
                  {action} ({count})
                </span>
              ))}
            </div>
            <Segmented
              ariaLabel="Horizontal axis metric"
              value={axis}
              onChange={setAxis}
              options={[
                { value: 'ratio', label: 'Cost ratio' },
                { value: 'cost', label: 'Cost ($)' },
              ]}
            />
          </div>
        }
      >
        <CostMarginScatter
          products={products}
          axis={axis}
          threshold={filters.marginThreshold}
        />
      </Panel>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel
          className="xl:col-span-8"
          title="Margin risk flags"
          bodyClassName="px-0 pb-0"
          footer={`${flagged.length} of ${products.length} products flagged · ${products.length - flagged.length} held at Maintain`}
        >
          {flagged.length === 0 ? (
            <div className="px-5 pb-5">
              <EmptyState title="No products flagged for the current selection" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="h-9 text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                    Product
                  </TableHead>
                  <TableHead className="hidden h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase sm:table-cell">
                    Revenue
                  </TableHead>
                  <TableHead className="hidden h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase md:table-cell">
                    Cost / revenue
                  </TableHead>
                  <TableHead className="h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                    Margin
                  </TableHead>
                  <TableHead className="hidden h-9 text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase lg:table-cell">
                    Segment
                  </TableHead>
                  <TableHead className="h-9 text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                    Action needed
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {flagged.map((product) => (
                  <TableRow
                    key={product.name}
                    className="border-border/80 hover:bg-muted/60"
                  >
                    <TableCell className="py-2.5">
                      <div className="text-[12.5px] leading-5 font-medium text-foreground">
                        {product.name}
                      </div>
                      <div className="mt-0.5 text-[11.5px] leading-4 text-muted-foreground">
                        {product.division}
                        <span aria-hidden="true"> · </span>
                        {product.factory}
                      </div>
                    </TableCell>
                    <TableCell className="tnum hidden py-2.5 text-right text-[12.5px] whitespace-nowrap text-foreground sm:table-cell">
                      {formatCurrency(product.sales)}
                    </TableCell>
                    <TableCell className="tnum hidden py-2.5 text-right text-[12.5px] whitespace-nowrap text-muted-foreground md:table-cell">
                      {formatPercent(product.costSalesRatio * 100)}
                    </TableCell>
                    <TableCell className="py-2.5 text-right">
                      <span
                        className={
                          product.belowThreshold
                            ? 'tnum text-[12.5px] font-medium text-negative'
                            : 'tnum text-[12.5px] text-foreground'
                        }
                      >
                        {formatPercent(product.margin)}
                      </span>
                    </TableCell>
                    <TableCell className="hidden py-2.5 text-[12px] whitespace-nowrap text-muted-foreground lg:table-cell">
                      {SEGMENT_LABELS[product.segment]}
                    </TableCell>
                    <TableCell className="py-2.5">
                      <ActionBadge action={product.action} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Panel>

        <Panel
          className="xl:col-span-4"
          title="Product segments"
        >
          <div className="flex flex-col gap-4">
            {segments.map((segment) => (
              <div key={segment.segment}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[12.5px] leading-5 font-medium text-foreground">
                    {SEGMENT_LABELS[segment.segment]}
                  </span>
                  <span className="tnum shrink-0 text-[11.5px] leading-4 text-muted-foreground">
                    {segment.products}{' '}
                    {segment.products === 1 ? 'product' : 'products'}
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(2, Math.min(100, segment.profitShare))}%`,
                      backgroundColor: SEGMENT_COLORS[segment.segment],
                    }}
                  />
                </div>
                <div className="tnum mt-1.5 flex justify-between gap-3 text-[11.5px] leading-4 text-muted-foreground">
                  <span>Profit share {formatPercent(segment.profitShare)}</span>
                  <span>Revenue share {formatPercent(segment.revenueShare)}</span>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  )
}
