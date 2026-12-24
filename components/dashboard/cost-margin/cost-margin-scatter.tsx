'use client'

import {
  CartesianGrid,
  ReferenceLine,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { TooltipFrame } from '../ui/chart-tooltip'
import { ACTION_COLORS, ACTION_ORDER } from '@/lib/dashboard/colors'
import {
  formatCompactCurrency,
  formatCurrency,
  formatPercent,
} from '@/lib/dashboard/format'
import type { ActionNeeded, ProductRow, Segment } from '@/lib/dashboard/types'

export type ScatterAxis = 'ratio' | 'cost'

const config = {
  products: { label: 'Products' },
} satisfies ChartConfig

interface ScatterPoint {
  name: string
  division: string
  x: number
  y: number
  z: number
  sales: number
  cost: number
  costRatio: number
  margin: number
  profit: number
  action: ActionNeeded
  segment: Segment
  below: boolean
}

function ScatterTooltip({
  active,
  payload,
  axis,
  threshold,
}: {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: ScatterPoint }>
  axis: ScatterAxis
  threshold: number
}) {
  const point = active && payload?.length ? payload[0]?.payload : undefined
  if (!point) return null
  return (
    <TooltipFrame
      title={point.name}
      rows={[
        {
          label: 'Gross margin',
          value: formatPercent(point.margin),
          color: ACTION_COLORS[point.action],
        },
        {
          label: axis === 'ratio' ? 'Cost / revenue' : 'Total cost',
          value:
            axis === 'ratio'
              ? formatPercent(point.costRatio * 100)
              : formatCurrency(point.cost),
        },
        { label: 'Revenue', value: formatCurrency(point.sales) },
        { label: 'Gross profit', value: formatCurrency(point.profit) },
        { label: 'Action', value: point.action, muted: true },
      ]}
      footnote={
        point.below
          ? `Below the ${threshold}% margin threshold`
          : `${point.division} · bubble sized by revenue`
      }
    />
  )
}

export function CostMarginScatter({
  products,
  axis,
  threshold,
}: {
  products: ProductRow[]
  axis: ScatterAxis
  threshold: number
}) {
  const points: ScatterPoint[] = products.map((product) => ({
    name: product.name,
    division: product.division,
    x: axis === 'ratio' ? product.costSalesRatio * 100 : product.cost,
    y: product.margin,
    z: product.sales,
    sales: product.sales,
    cost: product.cost,
    costRatio: product.costSalesRatio,
    margin: product.margin,
    profit: product.profit,
    action: product.action,
    segment: product.segment,
    below: product.belowThreshold,
  }))

  const maxCost = Math.max(1, ...products.map((product) => product.cost))
  const costCeiling = Math.ceil(maxCost / 1000) * 1000

  return (
    <ChartContainer config={config} className="aspect-auto h-[420px] w-full">
      <ScatterChart margin={{ top: 14, right: 16, bottom: 6, left: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          type="number"
          dataKey="x"
          domain={axis === 'ratio' ? [0, 100] : [0, costCeiling]}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={(value: number) =>
            axis === 'ratio' ? `${value}%` : formatCompactCurrency(value)
          }
        />
        <YAxis
          type="number"
          dataKey="y"
          domain={[0, 100]}
          width={46}
          tickLine={false}
          axisLine={false}
          tickMargin={6}
          tickFormatter={(value: number) => `${value}%`}
        />
        <ZAxis type="number" dataKey="z" range={[90, 520]} />
        <ReferenceLine
          y={threshold}
          stroke="var(--chart-3)"
          strokeDasharray="4 4"
          strokeWidth={1}
        />
        <ChartTooltip
          cursor={{ strokeDasharray: '3 3', stroke: 'var(--border)' }}
          content={<ScatterTooltip axis={axis} threshold={threshold} />}
        />
        {ACTION_ORDER.map((action) => {
          const series = points.filter((point) => point.action === action)
          if (!series.length) return null
          return (
            <Scatter
              key={action}
              name={action}
              data={series}
              fill={ACTION_COLORS[action]}
              fillOpacity={0.78}
              stroke="var(--card)"
              strokeWidth={1.5}
              isAnimationActive={false}
            />
          )
        })}
      </ScatterChart>
    </ChartContainer>
  )
}
