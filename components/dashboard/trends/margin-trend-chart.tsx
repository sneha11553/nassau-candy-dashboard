'use client'

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { TooltipFrame } from '../ui/chart-tooltip'
import {
  formatCurrency,
  formatMonthLong,
  formatMonthShort,
  formatPercent,
  formatPoints,
} from '@/lib/dashboard/format'
import type { MonthlyPoint } from '@/lib/dashboard/types'

const config = {
  margin: { label: 'Gross margin', color: 'var(--chart-1)' },
} satisfies ChartConfig

function MarginTooltip({
  active,
  payload,
  threshold,
}: {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: MonthlyPoint }>
  threshold: number
}) {
  const point = active && payload?.length ? payload[0]?.payload : undefined
  if (!point) return null
  const gap = point.margin - threshold
  return (
    <TooltipFrame
      title={formatMonthLong(point.month)}
      rows={[
        {
          label: 'Gross margin',
          value: formatPercent(point.margin),
          color: 'var(--chart-1)',
        },
        { label: 'Revenue', value: formatCurrency(point.sales) },
        { label: 'Gross profit', value: formatCurrency(point.profit) },
        { label: 'Cost', value: formatCurrency(point.cost), muted: true },
      ]}
      footnote={
        gap >= 0
          ? `${formatPoints(gap)} above the ${threshold}% threshold`
          : `${formatPoints(gap)} below the ${threshold}% threshold`
      }
    />
  )
}

export function MarginTrendChart({
  monthly,
  threshold,
}: {
  monthly: MonthlyPoint[]
  threshold: number
}) {
  const margins = monthly.map((point) => point.margin)
  const low = Math.max(0, Math.floor(Math.min(...margins) - 2))
  const high = Math.min(100, Math.ceil(Math.max(...margins) + 2))
  const domain: [number, number] = [Math.min(low, high - 5), Math.max(high, low + 5)]
  const showThreshold = threshold >= domain[0] && threshold <= domain[1]

  return (
    <ChartContainer config={config} className="aspect-auto h-[300px] w-full">
      <LineChart data={monthly} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="month"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          minTickGap={10}
          tickFormatter={(value: string) => formatMonthShort(value)}
        />
        <YAxis
          width={48}
          domain={domain}
          tickLine={false}
          axisLine={false}
          tickMargin={6}
          tickFormatter={(value: number) => `${value}%`}
        />
        <ChartTooltip
          cursor={{ stroke: 'var(--border)', strokeDasharray: '3 3' }}
          content={<MarginTooltip threshold={threshold} />}
        />
        {showThreshold && (
          <ReferenceLine
            y={threshold}
            stroke="var(--chart-3)"
            strokeDasharray="4 4"
            strokeWidth={1}
          />
        )}
        <Line
          type="monotone"
          dataKey="margin"
          stroke="var(--chart-1)"
          strokeWidth={2.25}
          dot={{ r: 2.5, fill: 'var(--card)', strokeWidth: 1.5 }}
          activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card)' }}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartContainer>
  )
}
