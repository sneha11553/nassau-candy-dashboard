'use client'

import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { TooltipFrame } from '../ui/chart-tooltip'
import { formatCurrency, formatPercent } from '@/lib/dashboard/format'
import type { GeoRow } from '@/lib/dashboard/types'

const config = {
  profitShare: { label: 'Profit share', color: 'var(--chart-1)' },
} satisfies ChartConfig

function GeoTooltip({
  active,
  payload,
  threshold,
  geoType,
}: {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: GeoRow }>
  threshold: number
  geoType: 'region' | 'state'
}) {
  const point = active && payload?.length ? payload[0]?.payload : undefined
  if (!point) return null
  return (
    <TooltipFrame
      title={point.name}
      rows={[
        {
          label: 'Profit share',
          value: formatPercent(point.profitShare),
          color: point.flagged ? 'var(--chart-3)' : 'var(--chart-1)',
        },
        { label: 'Revenue share', value: formatPercent(point.salesShare) },
        { label: 'Gross profit', value: formatCurrency(point.profit) },
        { label: 'Revenue', value: formatCurrency(point.sales), muted: true },
      ]}
      footnote={
        point.flagged
          ? `Over-dependent: above the ${threshold}% share limit for a single ${geoType === 'region' ? 'region' : 'state'}`
          : `Within the ${threshold}% share limit`
      }
    />
  )
}

export function GeographyChart({
  rows,
  threshold,
  geoType,
}: {
  rows: GeoRow[]
  threshold: number
  geoType: 'region' | 'state'
}) {
  const data = rows.slice(0, 10).map((row) => ({
    ...row,
    label: row.name.length > 14 ? `${row.name.slice(0, 13)}…` : row.name,
  }))
  const peak = Math.max(threshold + 4, ...data.map((row) => row.profitShare))
  const ceiling = Math.min(100, Math.ceil(peak / 10) * 10)
  const height = Math.max(180, data.length * 33 + 34)

  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height }}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 46, bottom: 4, left: 0 }}
        barCategoryGap={6}
      >
        <CartesianGrid horizontal={false} />
        <XAxis
          type="number"
          domain={[0, ceiling]}
          tickLine={false}
          axisLine={false}
          tickMargin={6}
          tickFormatter={(value: number) => `${value}%`}
        />
        <YAxis
          type="category"
          dataKey="label"
          width={108}
          interval={0}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
        />
        <ChartTooltip
          cursor={{ fill: 'var(--muted)', opacity: 0.7 }}
          content={<GeoTooltip threshold={threshold} geoType={geoType} />}
        />
        <ReferenceLine
          x={threshold}
          stroke="var(--chart-3)"
          strokeDasharray="4 4"
          strokeWidth={1}
        />
        <Bar
          dataKey="profitShare"
          radius={[0, 4, 4, 0]}
          maxBarSize={16}
          isAnimationActive={false}
        >
          {data.map((datum) => (
            <Cell
              key={datum.name}
              fill={datum.flagged ? 'var(--chart-3)' : 'var(--chart-1)'}
            />
          ))}
          <LabelList
            dataKey="profitShare"
            position="right"
            offset={6}
            fontSize={11}
            fill="var(--muted-foreground)"
            formatter={(value: unknown) => formatPercent(Number(value))}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}
