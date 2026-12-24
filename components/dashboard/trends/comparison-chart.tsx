'use client'

import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { TooltipFrame } from '../ui/chart-tooltip'
import {
  formatCompactCurrency,
  formatCurrency,
  formatMonthLong,
  formatMonthShort,
  formatPercent,
  formatPoints,
  formatSignedPercent,
} from '@/lib/dashboard/format'
import type { ComparisonRow } from '@/lib/dashboard/types'

export type ComparisonMetric = 'revenue' | 'profit' | 'margin'

const config = {
  previous: { label: 'Prior period', color: 'var(--chart-4)' },
  current: { label: 'Current period', color: 'var(--chart-1)' },
} satisfies ChartConfig

interface ComparisonDatum {
  label: string
  currentMonth: string
  previousMonth: string | null
  current: number
  previous: number | null
  changePct: number | null
  changePts: number | null
}

function metricValue(row: ComparisonRow, metric: ComparisonMetric, which: 'current' | 'previous') {
  if (metric === 'revenue') return which === 'current' ? row.currentSales : row.previousSales
  if (metric === 'profit') return which === 'current' ? row.currentProfit : row.previousProfit
  return which === 'current' ? row.currentMargin : row.previousMargin
}

function ComparisonTooltip({
  active,
  payload,
  metric,
}: {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: ComparisonDatum }>
  metric: ComparisonMetric
}) {
  const point = active && payload?.length ? payload[0]?.payload : undefined
  if (!point) return null
  const isMargin = metric === 'margin'
  const format = (value: number | null) =>
    value == null ? '—' : isMargin ? formatPercent(value) : formatCurrency(value)
  return (
    <TooltipFrame
      title={formatMonthLong(point.currentMonth)}
      rows={[
        {
          label: 'Current period',
          value: format(point.current),
          color: 'var(--chart-1)',
        },
        {
          label: point.previousMonth ? formatMonthLong(point.previousMonth) : 'Prior period',
          value: format(point.previous),
          color: 'var(--chart-4)',
        },
        {
          label: 'Change',
          value: isMargin
            ? point.changePts == null
              ? '—'
              : formatPoints(point.changePts)
            : point.changePct == null
              ? '—'
              : formatSignedPercent(point.changePct),
          muted: true,
        },
      ]}
      footnote={
        point.previousMonth
          ? 'Months are aligned by position in each period'
          : 'No matching month in the prior period'
      }
    />
  )
}

export function ComparisonChart({
  months,
  metric,
}: {
  months: ComparisonRow[]
  metric: ComparisonMetric
}) {
  const data = useMemo<ComparisonDatum[]>(
    () =>
      months.map((row) => {
        const current = Number(metricValue(row, metric, 'current') ?? 0)
        const previousRaw = metricValue(row, metric, 'previous')
        const previous = previousRaw == null ? null : Number(previousRaw)
        return {
          label: formatMonthShort(row.month),
          currentMonth: row.month,
          previousMonth: row.previousMonth,
          current,
          previous,
          changePct:
            previous != null && previous !== 0
              ? ((current - previous) / Math.abs(previous)) * 100
              : null,
          changePts: previous != null ? current - previous : null,
        }
      }),
    [months, metric],
  )

  if (metric === 'margin') {
    const values = data.flatMap((datum) =>
      datum.previous == null ? [datum.current] : [datum.current, datum.previous],
    )
    const low = Math.max(0, Math.floor(Math.min(...values) - 2))
    const high = Math.min(100, Math.ceil(Math.max(...values) + 2))
    const domain: [number, number] = [Math.min(low, high - 4), Math.max(high, low + 4)]

    return (
      <ChartContainer config={config} className="aspect-auto h-[280px] w-full">
        <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            minTickGap={8}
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
            content={<ComparisonTooltip metric={metric} />}
          />
          <Line
            type="monotone"
            dataKey="previous"
            stroke="var(--chart-4)"
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card)' }}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="current"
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

  return (
    <ChartContainer config={config} className="aspect-auto h-[280px] w-full">
      <BarChart
        data={data}
        margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
        barGap={4}
        barCategoryGap="26%"
      >
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          minTickGap={8}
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
          content={<ComparisonTooltip metric={metric} />}
        />
        <Bar
          dataKey="previous"
          fill="color-mix(in oklab, var(--chart-1) 28%, var(--card))"
          radius={[4, 4, 0, 0]}
          maxBarSize={22}
          isAnimationActive={false}
        />
        <Bar
          dataKey="current"
          fill="var(--chart-1)"
          radius={[4, 4, 0, 0]}
          maxBarSize={22}
          isAnimationActive={false}
        />
      </BarChart>
    </ChartContainer>
  )
}
