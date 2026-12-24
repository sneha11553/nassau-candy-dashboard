'use client'

import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { TooltipFrame } from '../ui/chart-tooltip'
import {
  formatCompactCurrency,
  formatCurrency,
  formatMonthLong,
  formatMonthShort,
  formatPercent,
} from '@/lib/dashboard/format'
import type { MonthlyPoint } from '@/lib/dashboard/types'

const config = {
  sales: { label: 'Revenue', color: 'var(--chart-1)' },
  profit: { label: 'Gross profit', color: 'var(--chart-2)' },
} satisfies ChartConfig

function TrendTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: MonthlyPoint }>
}) {
  const point = active && payload?.length ? payload[0]?.payload : undefined
  if (!point) return null
  return (
    <TooltipFrame
      title={formatMonthLong(point.month)}
      rows={[
        { label: 'Revenue', value: formatCurrency(point.sales), color: 'var(--chart-1)' },
        {
          label: 'Gross profit',
          value: formatCurrency(point.profit),
          color: 'var(--chart-2)',
        },
        { label: 'Cost', value: formatCurrency(point.cost) },
        { label: 'Gross margin', value: formatPercent(point.margin), muted: true },
      ]}
    />
  )
}

export function RevenueProfitTrend({
  data,
  height = 280,
}: {
  data: MonthlyPoint[]
  height?: number
}) {
  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height }}>
      <ComposedChart data={data} margin={{ top: 8, right: 6, left: 0, bottom: 0 }} barCategoryGap="26%">
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="month"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          minTickGap={12}
          tickFormatter={(value: string) => formatMonthShort(value)}
        />
        <YAxis
          width={52}
          tickLine={false}
          axisLine={false}
          tickMargin={6}
          tickFormatter={(value: number) => formatCompactCurrency(value)}
        />
        <ChartTooltip
          cursor={{ fill: 'var(--muted)', opacity: 0.7 }}
          content={<TrendTooltip />}
        />
        <Bar
          dataKey="sales"
          fill="var(--color-sales)"
          radius={[4, 4, 0, 0]}
          maxBarSize={24}
          isAnimationActive={false}
        />
        <Line
          type="monotone"
          dataKey="profit"
          stroke="var(--color-profit)"
          strokeWidth={2.25}
          dot={false}
          activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card)' }}
          isAnimationActive={false}
        />
      </ComposedChart>
    </ChartContainer>
  )
}
