'use client'

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
  formatSignedCurrency,
  shortProductName,
} from '@/lib/dashboard/format'
import type { SimulatorRow } from '@/lib/dashboard/types'

const nowConfig = {
  profitNow: { label: 'Today (actual)', color: 'var(--chart-4)' },
  profitAfter: { label: 'Simulated', color: 'var(--chart-1)' },
} satisfies ChartConfig

const changeConfig = {
  change: { label: 'Change in gross profit', color: 'var(--chart-1)' },
} satisfies ChartConfig

interface SimDatum {
  name: string
  short: string
  division: string
  profitNow: number
  profitAfter: number
  change: number
  marginNow: number
  marginAfter: number
  affected: boolean
}

function toDatum(row: SimulatorRow): SimDatum {
  return {
    name: row.name,
    short: shortProductName(row.name),
    division: row.division,
    profitNow: row.profitNow,
    profitAfter: row.profitAfter,
    change: row.change,
    marginNow: row.marginNow,
    marginAfter: row.marginAfter,
    affected: row.affected,
  }
}

function SimTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: SimDatum }>
}) {
  const point = active && payload?.length ? payload[0]?.payload : undefined
  if (!point) return null
  return (
    <TooltipFrame
      title={point.name}
      rows={[
        {
          label: 'Today (actual)',
          value: formatCurrency(point.profitNow),
          color: 'color-mix(in oklab, var(--chart-4) 45%, var(--card))',
        },
        {
          label: 'Simulated',
          value: formatCurrency(point.profitAfter),
          color: 'var(--chart-1)',
        },
        {
          label: 'Change',
          value: formatSignedCurrency(point.change),
          muted: true,
        },
        {
          label: 'Margin',
          value: `${formatPercent(point.marginNow)} → ${formatPercent(point.marginAfter)}`,
          muted: true,
        },
      ]}
      footnote={
        point.affected
          ? 'Affected by the current scenario'
          : 'Not affected — sliders do not apply to this product'
      }
    />
  )
}

export function NowVsAfterChart({ rows }: { rows: SimulatorRow[] }) {
  const data = rows.map(toDatum)
  const height = Math.max(260, data.length * 40 + 36)

  return (
    <ChartContainer config={nowConfig} className="aspect-auto w-full" style={{ height }}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 14, bottom: 4, left: 0 }}
        barGap={2}
        barCategoryGap={8}
      >
        <CartesianGrid horizontal={false} />
        <XAxis
          type="number"
          tickLine={false}
          axisLine={false}
          tickMargin={6}
          tickFormatter={(value: number) => formatCompactCurrency(value)}
        />
        <YAxis
          type="category"
          dataKey="short"
          width={142}
          interval={0}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
        />
        <ChartTooltip
          cursor={{ fill: 'var(--muted)', opacity: 0.7 }}
          content={<SimTooltip />}
        />
        <Bar
          dataKey="profitNow"
          fill="color-mix(in oklab, var(--chart-4) 32%, var(--card))"
          radius={[0, 4, 4, 0]}
          maxBarSize={11}
          isAnimationActive={false}
        />
        <Bar
          dataKey="profitAfter"
          fill="var(--chart-1)"
          radius={[0, 4, 4, 0]}
          maxBarSize={11}
          isAnimationActive={false}
        />
      </BarChart>
    </ChartContainer>
  )
}

export function SimChangeChart({ rows }: { rows: SimulatorRow[] }) {
  const data = rows.map(toDatum).sort((a, b) => b.change - a.change)
  const values = data.map((datum) => datum.change)
  const low = Math.min(0, ...values)
  const high = Math.max(0, ...values)
  const pad = (high - low) * 0.08 || 1
  const domain: [number, number] = [low < 0 ? low - pad : 0, high + pad]
  const height = Math.max(260, data.length * 32 + 36)

  return (
    <ChartContainer config={changeConfig} className="aspect-auto w-full" style={{ height }}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 14, bottom: 4, left: 0 }}
        barCategoryGap={6}
      >
        <CartesianGrid horizontal={false} />
        <XAxis
          type="number"
          domain={domain}
          tickLine={false}
          axisLine={false}
          tickMargin={6}
          tickFormatter={(value: number) => formatCompactCurrency(value)}
        />
        <YAxis
          type="category"
          dataKey="short"
          width={144}
          interval={0}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
        />
        <ChartTooltip
          cursor={{ fill: 'var(--muted)', opacity: 0.7 }}
          content={<SimTooltip />}
        />
        <ReferenceLine x={0} stroke="var(--border)" />
        <Bar dataKey="change" radius={[0, 4, 4, 0]} maxBarSize={15} isAnimationActive={false}>
          {data.map((datum) => (
            <Cell
              key={datum.name}
              fill={
                datum.change > 0.005
                  ? 'var(--chart-2)'
                  : datum.change < -0.005
                    ? 'var(--chart-3)'
                    : 'var(--muted-foreground)'
              }
            />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}
