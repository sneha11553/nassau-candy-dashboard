'use client'

import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { TooltipFrame } from '../ui/chart-tooltip'
import {
  formatCurrency,
  formatPercent,
  formatPoints,
} from '@/lib/dashboard/format'
import type { DivisionRow } from '@/lib/dashboard/types'

const config = {
  revenueShare: { label: 'Revenue share', color: 'var(--chart-1)' },
  profitShare: { label: 'Profit share', color: 'var(--chart-2)' },
} satisfies ChartConfig

interface ShareDatum {
  name: string
  revenueShare: number
  profitShare: number
  sales: number
  profit: number
  margin: number
  imbalance: number
  flag: boolean
}

function ShareTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: ShareDatum }>
}) {
  const point = active && payload?.length ? payload[0]?.payload : undefined
  if (!point) return null
  return (
    <TooltipFrame
      title={point.name}
      rows={[
        {
          label: 'Revenue share',
          value: formatPercent(point.revenueShare),
          color: 'var(--chart-1)',
        },
        {
          label: 'Profit share',
          value: formatPercent(point.profitShare),
          color: 'var(--chart-2)',
        },
        { label: 'Revenue', value: formatCurrency(point.sales) },
        { label: 'Gross profit', value: formatCurrency(point.profit) },
        { label: 'Gross margin', value: formatPercent(point.margin), muted: true },
        { label: 'Share gap', value: formatPoints(point.imbalance), muted: true },
      ]}
      footnote={point.flag ? 'Imbalance above 10 points' : 'Revenue and profit shares are aligned'}
    />
  )
}

export function DivisionShareChart({ divisions }: { divisions: DivisionRow[] }) {
  const data: ShareDatum[] = divisions.map((division) => ({
    name: division.name,
    revenueShare: division.revenueShare,
    profitShare: division.profitShare,
    sales: division.sales,
    profit: division.profit,
    margin: division.margin,
    imbalance: division.imbalance,
    flag: division.imbalanceFlag,
  }))

  return (
    <ChartContainer config={config} className="aspect-auto h-[280px] w-full">
      <BarChart
        data={data}
        margin={{ top: 18, right: 8, left: 0, bottom: 0 }}
        barGap={4}
        barCategoryGap="30%"
      >
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="name"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
        />
        <YAxis
          width={46}
          tickLine={false}
          axisLine={false}
          tickMargin={6}
          tickFormatter={(value: number) => `${value}%`}
        />
        <ChartTooltip
          cursor={{ fill: 'var(--muted)', opacity: 0.7 }}
          content={<ShareTooltip />}
        />
        <Bar
          dataKey="revenueShare"
          fill="var(--color-revenueShare)"
          radius={[4, 4, 0, 0]}
          maxBarSize={40}
          isAnimationActive={false}
        >
          <LabelList
            dataKey="revenueShare"
            position="top"
            offset={6}
            fontSize={11}
            fill="var(--muted-foreground)"
            formatter={(value: unknown) => formatPercent(Number(value), 0)}
          />
        </Bar>
        <Bar
          dataKey="profitShare"
          fill="var(--color-profitShare)"
          radius={[4, 4, 0, 0]}
          maxBarSize={40}
          isAnimationActive={false}
        >
          <LabelList
            dataKey="profitShare"
            position="top"
            offset={6}
            fontSize={11}
            fill="var(--muted-foreground)"
            formatter={(value: unknown) => formatPercent(Number(value), 0)}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}
