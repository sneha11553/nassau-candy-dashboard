'use client'

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { TooltipFrame } from '../ui/chart-tooltip'
import {
  formatCurrency,
  formatPercent,
  shortProductName,
} from '@/lib/dashboard/format'
import type { ProductRow } from '@/lib/dashboard/types'

const config = {
  margin: { label: 'Gross margin', color: 'var(--chart-1)' },
} satisfies ChartConfig

interface LeaderboardDatum {
  name: string
  short: string
  division: string
  margin: number
  profit: number
  below: boolean
  action: string
}

function LeaderboardTooltip({
  active,
  payload,
  threshold,
}: {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: LeaderboardDatum }>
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
          color: point.below ? 'var(--chart-3)' : 'var(--chart-1)',
        },
        { label: 'Gross profit', value: formatCurrency(point.profit) },
        { label: 'Division', value: point.division, muted: true },
        { label: 'Action', value: point.action, muted: true },
      ]}
      footnote={
        point.below
          ? `Below the ${threshold}% margin threshold`
          : `Above the ${threshold}% margin threshold`
      }
    />
  )
}

export function MarginLeaderboard({
  products,
  threshold,
}: {
  products: ProductRow[]
  threshold: number
}) {
  const data: LeaderboardDatum[] = [...products]
    .sort((a, b) => b.margin - a.margin)
    .map((product) => ({
      name: product.name,
      short: shortProductName(product.name),
      division: product.division,
      margin: product.margin,
      profit: product.profit,
      below: product.belowThreshold,
      action: product.action,
    }))
  const height = Math.max(300, data.length * 31 + 36)

  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height }}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 48, bottom: 4, left: 0 }}
        barCategoryGap={6}
      >
        <CartesianGrid horizontal={false} />
        <XAxis
          type="number"
          domain={[0, 100]}
          tickLine={false}
          axisLine={false}
          tickMargin={6}
          tickFormatter={(value: number) => `${value}%`}
        />
        <YAxis
          type="category"
          dataKey="short"
          width={156}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          interval={0}
        />
        <ChartTooltip
          cursor={{ fill: 'var(--muted)', opacity: 0.7 }}
          content={<LeaderboardTooltip threshold={threshold} />}
        />
        <ReferenceLine
          x={threshold}
          stroke="var(--muted-foreground)"
          strokeDasharray="4 4"
          strokeWidth={1}
        />
        <Bar dataKey="margin" radius={[0, 4, 4, 0]} maxBarSize={16} isAnimationActive={false}>
          {data.map((datum) => (
            <Cell
              key={datum.name}
              fill={datum.below ? 'var(--chart-3)' : 'var(--chart-1)'}
            />
          ))}
          <LabelList
            dataKey="margin"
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
