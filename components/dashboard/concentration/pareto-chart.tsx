'use client'

import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { TooltipFrame } from '../ui/chart-tooltip'
import {
  formatCompactCurrency,
  formatCurrency,
  formatPercent,
  shortProductName,
} from '@/lib/dashboard/format'
import type { ParetoPoint, ParetoResult } from '@/lib/dashboard/types'

const config = {
  value: { label: 'Value', color: 'var(--chart-1)' },
  cumulative: { label: 'Cumulative share', color: 'var(--chart-4)' },
} satisfies ChartConfig

interface ParetoDatum {
  name: string
  label: string
  value: number
  share: number
  cumulative: number
  vital: boolean
  rank: number
}

function ParetoTooltip({
  active,
  payload,
  metric,
  threshold,
}: {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: ParetoDatum }>
  metric: 'profit' | 'sales'
  threshold: number
}) {
  const point = active && payload?.length ? payload[0]?.payload : undefined
  if (!point) return null
  const metricLabel = metric === 'profit' ? 'Gross profit' : 'Revenue'
  return (
    <TooltipFrame
      title={`#${point.rank} · ${point.name}`}
      rows={[
        {
          label: metricLabel,
          value: formatCurrency(point.value),
          color: point.vital ? 'var(--chart-1)' : 'var(--muted-foreground)',
        },
        { label: 'Share of total', value: formatPercent(point.share) },
        {
          label: 'Cumulative share',
          value: formatPercent(point.cumulative),
          color: 'var(--chart-4)',
        },
      ]}
      footnote={
        point.vital
          ? `Inside the vital few that deliver ${threshold}% of ${metricLabel.toLowerCase()}`
          : `Outside the top products that deliver ${threshold}%`
      }
    />
  )
}

export function ParetoChart({
  pareto,
  metric,
}: {
  pareto: ParetoResult
  metric: 'profit' | 'sales'
}) {
  const data: ParetoDatum[] = pareto.points.map((point: ParetoPoint) => {
    const short = shortProductName(point.name)
    return {
      name: point.name,
      label: short.length > 13 ? `${short.slice(0, 12)}…` : short,
      value: point.value,
      share: point.share,
      cumulative: point.cumulative,
      vital: point.inVitalFew,
      rank: point.rank,
    }
  })

  return (
    <ChartContainer config={config} className="aspect-auto h-[364px] w-full">
      <ComposedChart
        data={data}
        margin={{ top: 24, right: 12, bottom: 4, left: 4 }}
        barCategoryGap="24%"
      >
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="label"
          interval={0}
          angle={-35}
          textAnchor="end"
          height={64}
          tickMargin={8}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          yAxisId="left"
          width={52}
          tickCount={5}
          tickLine={false}
          axisLine={false}
          tickMargin={6}
          tickFormatter={(value: number) => formatCompactCurrency(value)}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          domain={[0, 100]}
          ticks={[0, 25, 50, 75, 100]}
          width={42}
          tickLine={false}
          axisLine={false}
          tickMargin={6}
          tickFormatter={(value: number) => `${value}%`}
        />
        <ChartTooltip
          cursor={{ fill: 'var(--muted)', opacity: 0.7 }}
          content={<ParetoTooltip metric={metric} threshold={pareto.threshold} />}
        />
        <ReferenceLine
          yAxisId="right"
          y={pareto.threshold}
          stroke="var(--muted-foreground)"
          strokeDasharray="4 4"
          strokeWidth={1}
        />
        <Bar
          yAxisId="left"
          dataKey="value"
          radius={[4, 4, 0, 0]}
          maxBarSize={38}
          isAnimationActive={false}
        >
          {data.map((datum) => (
            <Cell
              key={datum.name}
              fill={
                datum.vital
                  ? 'var(--chart-1)'
                  : 'color-mix(in oklab, var(--chart-1) 22%, var(--card))'
              }
            />
          ))}
        </Bar>
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="cumulative"
          stroke="var(--chart-4)"
          strokeWidth={2}
          dot={{ r: 2.5, fill: 'var(--card)', strokeWidth: 1.5 }}
          activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card)' }}
          isAnimationActive={false}
        />
      </ComposedChart>
    </ChartContainer>
  )
}
