'use client'

import { useState } from 'react'
import { useDashboardReady } from '../dashboard-provider'
import { NoDataState } from '../no-data'
import { ContributionChart } from './contribution-chart'
import { MarginLeaderboard } from './margin-leaderboard'
import { PerformerList } from './performer-list'
import { ProductGallery } from './product-gallery'
import { ProductShowcase } from './product-showcase'
import { ProductTable } from './product-table'
import { Panel } from '../ui/panel'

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

export function ProductsPage() {
  const { filters, view } = useDashboardReady()
  const [selectedName, setSelectedName] = useState<string | null>(null)

  if (view.rows.length === 0) return <NoDataState />

  const products = view.products
  const topPerformers = [...products].sort((a, b) => b.profit - a.profit).slice(0, 4)
  const lowestMargins = [...products].sort((a, b) => a.margin - b.margin).slice(0, 4)
  const gallery = [...products].sort((a, b) => b.profit - a.profit)

  return (
    <div className="flex flex-col gap-4">
      <ProductShowcase selectedName={selectedName} onSelect={setSelectedName} />

      <ProductGallery
        products={gallery}
        threshold={filters.marginThreshold}
        selectedName={selectedName}
        onSelect={setSelectedName}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Panel title="Top performers">
          <PerformerList products={topPerformers} metric="profit" />
        </Panel>
        <Panel title="Lowest margin products">
          <PerformerList products={lowestMargins} metric="margin" />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <Panel
          className="md:col-span-7"
          title="Product margin leaderboard"
          action={
            <div className="flex items-center gap-3">
              <LegendDot color="var(--chart-1)" label="Above threshold" />
              <LegendDot color="var(--chart-3)" label="Below threshold" />
            </div>
          }
        >
          <MarginLeaderboard products={products} threshold={filters.marginThreshold} />
        </Panel>

        <Panel
          className="md:col-span-5"
          title="Profit contribution by product"
        >
          <ContributionChart products={products} />
        </Panel>
      </div>

      <ProductTable products={products} />
    </div>
  )
}
