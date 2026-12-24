'use client'

import { Cell, Pie, PieChart } from 'recharts'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { TooltipFrame } from '../ui/chart-tooltip'
import {
  formatCompactCurrency,
  formatCurrency,
  formatPercent,
  shortProductName,
} from '@/lib/dashboard/format'
import type { ProductRow } from '@/lib/dashboard/types'

const config = {
  profit: { label: 'Gross profit' },
} satisfies ChartConfig

const PALETTE = [
  'var(--chart-1)',
  'var(--chart-4)',
  'var(--chart-2)',
  'var(--chart-5)',
  'var(--chart-3)',
  'color-mix(in oklab, var(--chart-1) 45%, var(--card))',
]

interface ContributionSlice {
  name: string
  short: string
  profit: number
  share: number
  color: string
  combined: boolean
}

function ContributionTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: ContributionSlice }>
}) {
  const slice = active && payload?.length ? payload[0]?.payload : undefined
  if (!slice) return null
  return (
    <TooltipFrame
      title={slice.name}
      rows={[
        {
          label: 'Gross profit',
          value: formatCurrency(slice.profit),
          color: slice.color,
        },
        { label: 'Share of profit', value: formatPercent(slice.share), muted: true },
      ]}
    />
  )
}

export function ContributionChart({ products }: { products: ProductRow[] }) {
  const sorted = [...products].sort((a, b) => b.profit - a.profit)
  const total = sorted.reduce((sum, product) => sum + product.profit, 0)
  const topCount = Math.min(5, sorted.length)
  const head = sorted.slice(0, topCount)
  const rest = sorted.slice(topCount)

  const slices: ContributionSlice[] = head.map((product, index) => ({
    name: product.name,
    short: shortProductName(product.name),
    profit: product.profit,
    share: total > 0 ? (product.profit / total) * 100 : 0,
    color: PALETTE[index % PALETTE.length],
    combined: false,
  }))
  if (rest.length) {
    const restProfit = rest.reduce((sum, product) => sum + product.profit, 0)
    slices.push({
      name: `All other (${rest.length} products)`,
      short: `All other (${rest.length})`,
      profit: restProfit,
      share: total > 0 ? (restProfit / total) * 100 : 0,
      color: PALETTE[5],
      combined: true,
    })
  }

  return (
    <div className="flex h-full flex-col">
      <div className="relative mx-auto h-[196px] w-[196px]">
        <ChartContainer config={config} className="aspect-square h-full w-full">
          <PieChart>
            <ChartTooltip content={<ContributionTooltip />} />
            <Pie
              data={slices}
              dataKey="profit"
              nameKey="name"
              innerRadius={64}
              outerRadius={90}
              paddingAngle={2}
              cornerRadius={4}
              strokeWidth={0}
              isAnimationActive={false}
            >
              {slices.map((slice) => (
                <Cell key={slice.name} fill={slice.color} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[10px] leading-4 font-medium tracking-[0.07em] text-muted-foreground uppercase">
            Gross profit
          </span>
          <span className="tnum mt-0.5 text-[17px] leading-5 font-semibold text-foreground">
            {formatCompactCurrency(total)}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-col">
        {slices.map((slice) => (
          <div
            key={slice.name}
            className="flex items-center justify-between gap-3 border-t border-border/70 py-2 first:border-t-0"
          >
            <span className="flex min-w-0 items-center gap-2 text-[12.5px] text-foreground">
              <span
                className="size-2 shrink-0 rounded-[3px]"
                style={{ backgroundColor: slice.color }}
                aria-hidden="true"
              />
              <span className="truncate" title={slice.name}>
                {slice.short}
              </span>
            </span>
            <span className="flex shrink-0 items-baseline gap-2">
              <span className="tnum text-[12.5px] font-medium text-foreground">
                {formatCompactCurrency(slice.profit)}
              </span>
              <span className="tnum w-10 text-right text-[11px] text-muted-foreground">
                {formatPercent(slice.share)}
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
