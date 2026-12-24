'use client'

import { useDashboardReady } from '../dashboard-provider'
import { NoDataState } from '../no-data'
import { CommandCenter } from './command-center'
import { ExecutiveInsights } from './executive-insights'
import { CostDistribution } from './cost-distribution'
import { Highlights } from './highlights'
import { ProductOverviewList } from './product-overview-list'
import { RevenueProfitTrend } from './revenue-profit-trend'
import { Panel } from '../ui/panel'
import { divisionSummary } from '@/lib/dashboard/metrics'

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

export function OverviewPage() {
  const { view } = useDashboardReady()

  if (view.rows.length === 0) return <NoDataState />

  const { monthly, products } = view
  const divisions = divisionSummary(products)

  return (
    <div className="flex flex-col gap-4">
      <CommandCenter />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Panel
          className="h-full md:col-span-2 xl:col-span-1"
          title="Revenue and profit trend"
          action={
            <div className="flex items-center gap-3">
              <LegendDot color="var(--chart-1)" label="Revenue" />
              <LegendDot color="var(--chart-2)" label="Gross profit" />
            </div>
          }
        >
          {monthly.length === 0 ? (
            <p className="py-16 text-center text-[13px] text-muted-foreground">
              No monthly data for this selection.
            </p>
          ) : (
            <RevenueProfitTrend data={monthly} height={236} />
          )}
        </Panel>

        <Panel className="h-full" title="Product profitability">
          <ProductOverviewList products={products} />
        </Panel>

        <Panel className="h-full" title="Cost distribution">
          <CostDistribution divisions={divisions} />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <ExecutiveInsights />

        <Panel title="Highlights">
          <Highlights />
        </Panel>
      </div>
    </div>
  )
}
