'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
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
import { DivisionCards } from './division-cards'
import { DivisionCampus } from './division-campus'
import { DivisionShareChart } from './division-share-chart'
import { MarginSpreadChart } from './margin-spread-chart'
import { Panel } from '../ui/panel'
import { StatusBadge } from '../ui/status-badge'
import { divisionColor } from '@/lib/dashboard/colors'
import {
  divisionMarginSpread,
  divisionSummary,
} from '@/lib/dashboard/metrics'
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatPoints,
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

export function DivisionsPage() {
  const { filters, view } = useDashboardReady()
  const [focus, setFocus] = useState<string | null>(null)

  if (view.rows.length === 0) return <NoDataState />

  const divisions = divisionSummary(view.products)
  const spreads = divisionMarginSpread(view.rows)
  const activeFocus =
    focus && divisions.some((division) => division.name === focus) ? focus : null

  const tableRows = activeFocus
    ? divisions.filter((division) => division.name === activeFocus)
    : divisions
  const visibleSpreads = activeFocus
    ? spreads.filter((spread) => spread.name === activeFocus)
    : spreads

  return (
    <div className="flex flex-col gap-4">
      {activeFocus && (
        <div className="flex flex-wrap items-center justify-end gap-2 px-1">
          <button
            type="button"
            onClick={() => setFocus(null)}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-[12px] leading-4 font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none"
          >
            Focused on {activeFocus}
            <X className="size-3" aria-hidden="true" />
            <span className="sr-only">Clear division focus</span>
          </button>
        </div>
      )}

      <DivisionCampus
        divisions={divisions}
        threshold={filters.marginThreshold}
        focus={activeFocus}
        onToggle={(name) => setFocus((current) => (current === name ? null : name))}
      />

      <DivisionCards
        divisions={divisions}
        focus={activeFocus}
        onToggle={(name) => setFocus((current) => (current === name ? null : name))}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <Panel
          className="md:col-span-6"
          title="Revenue vs profit share"
          action={
            <div className="flex items-center gap-3">
              <LegendDot color="var(--chart-1)" label="Revenue share" />
              <LegendDot color="var(--chart-2)" label="Profit share" />
            </div>
          }
        >
          <DivisionShareChart divisions={divisions} />
        </Panel>

        <Panel
          className="md:col-span-6"
          title="Margin distribution by division"
        >
          <MarginSpreadChart
            spreads={visibleSpreads}
            threshold={filters.marginThreshold}
          />
        </Panel>
      </div>

      <Panel
        title="Division summary"
        bodyClassName="px-0 pb-0"
        footer={`${tableRows.length} of ${divisions.length} divisions shown · ${formatNumber(view.totals.orderLines)} order lines in scope`}
      >
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="h-9 text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Division
              </TableHead>
              <TableHead className="h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Products
              </TableHead>
              <TableHead className="h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Revenue
              </TableHead>
              <TableHead className="h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Gross profit
              </TableHead>
              <TableHead className="h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Margin
              </TableHead>
              <TableHead className="hidden h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase lg:table-cell">
                Revenue share
              </TableHead>
              <TableHead className="hidden h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase lg:table-cell">
                Profit share
              </TableHead>
              <TableHead className="hidden h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase sm:table-cell">
                Share gap
              </TableHead>
              <TableHead className="h-9 text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Status
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tableRows.map((division) => (
              <TableRow key={division.name} className="border-border/80 hover:bg-muted/60">
                <TableCell className="py-3">
                  <span className="flex items-center gap-2">
                    <span
                      className="size-2.5 rounded-[3px]"
                      style={{ backgroundColor: divisionColor(division.name) }}
                      aria-hidden="true"
                    />
                    <span className="text-[12.5px] font-medium text-foreground">
                      {division.name}
                    </span>
                  </span>
                </TableCell>
                <TableCell className="tnum py-3 text-right text-[12.5px] text-muted-foreground">
                  {division.products}
                </TableCell>
                <TableCell className="tnum py-3 text-right text-[12.5px] text-foreground">
                  {formatCurrency(division.sales)}
                </TableCell>
                <TableCell className="tnum py-3 text-right text-[12.5px] font-medium text-foreground">
                  {formatCurrency(division.profit)}
                </TableCell>
                <TableCell className="tnum py-3 text-right text-[12.5px] text-foreground">
                  {formatPercent(division.margin)}
                </TableCell>
                <TableCell className="tnum hidden py-3 text-right text-[12.5px] text-muted-foreground lg:table-cell">
                  {formatPercent(division.revenueShare)}
                </TableCell>
                <TableCell className="tnum hidden py-3 text-right text-[12.5px] text-muted-foreground lg:table-cell">
                  {formatPercent(division.profitShare)}
                </TableCell>
                <TableCell className="tnum hidden py-3 text-right text-[12.5px] text-muted-foreground sm:table-cell">
                  {formatPoints(division.imbalance)}
                </TableCell>
                <TableCell className="py-3">
                  {division.imbalanceFlag ? (
                    <StatusBadge tone="warning">Imbalance flag</StatusBadge>
                  ) : (
                    <StatusBadge tone="positive">Balanced</StatusBadge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>
    </div>
  )
}
