'use client'

import { Bar, BarChart, CartesianGrid, Cell, LabelList, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { TooltipFrame } from '../ui/chart-tooltip'
import { divisionColor } from '@/lib/dashboard/colors'
import {
  formatPercent,
  formatPoints,
  shortProductName,
} from '@/lib/dashboard/format'
import type { ProductRow } from '@/lib/dashboard/types'

const config = {
  marginVolatility: { label: 'Margin volatility', color: 'var(--chart-1)' },
} satisfies ChartConfig

interface VolatilityDatum {
  name: string
  short: string
  division: string
  volatility: number
  margin: number
  color: string
}

function VolatilityTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: VolatilityDatum }>
}) {
  const point = active && payload?.length ? payload[0]?.payload : undefined
  if (!point) return null
  return (
    <TooltipFrame
      title={point.name}
      rows={[
        {
          label: 'Margin volatility',
          value: formatPoints(point.volatility),
          color: point.color,
        },
        { label: 'Current margin', value: formatPercent(point.margin) },
        { label: 'Division', value: point.division, muted: true },
      ]}
      footnote="Standard deviation of the product's monthly gross margin"
    />
  )
}

export function VolatilityChart({ products }: { products: ProductRow[] }) {
  const data: VolatilityDatum[] = [...products]
    .sort((a, b) => b.marginVolatility - a.marginVolatility)
    .map((product) => ({
      name: product.name,
      short: shortProductName(product.name),
      division: product.division,
      volatility: Number(product.marginVolatility.toFixed(2)),
      margin: product.margin,
      color: divisionColor(product.division),
    }))
  const height = Math.max(280, data.length * 30 + 36)

  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height }}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 52, bottom: 4, left: 0 }}
        barCategoryGap={6}
      >
        <CartesianGrid horizontal={false} />
        <XAxis
          type="number"
          tickLine={false}
          axisLine={false}
          tickMargin={6}
          tickFormatter={(value: number) => `${value}`}
        />
        <YAxis
          type="category"
          dataKey="short"
          width={150}
          interval={0}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
        />
        <ChartTooltip
          cursor={{ fill: 'var(--muted)', opacity: 0.7 }}
          content={<VolatilityTooltip />}
        />
        <Bar
          dataKey="volatility"
          radius={[0, 4, 4, 0]}
          maxBarSize={15}
          isAnimationActive={false}
        >
          {data.map((datum) => (
            <Cell key={datum.name} fill={datum.color} />
          ))}
          <LabelList
            dataKey="volatility"
            position="right"
            offset={6}
            fontSize={11}
            fill="var(--muted-foreground)"
            formatter={(value: unknown) => formatPoints(Number(value))}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}
