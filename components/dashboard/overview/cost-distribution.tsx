'use client'

import { Cell, Pie, PieChart } from 'recharts'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { TooltipFrame, toNumber } from '../ui/chart-tooltip'
import { divisionColor } from '@/lib/dashboard/colors'
import {
  formatCompactCurrency,
  formatCurrency,
  formatPercent,
} from '@/lib/dashboard/format'
import type { DivisionRow } from '@/lib/dashboard/types'

const config = {
  cost: { label: 'Cost' },
} satisfies ChartConfig

interface CostSlice {
  name: string
  cost: number
  share: number
  color: string
}

function CostTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: ReadonlyArray<{ payload?: CostSlice }>
}) {
  const slice = active && payload?.length ? payload[0]?.payload : undefined
  if (!slice) return null
  return (
    <TooltipFrame
      title={slice.name}
      rows={[
        { label: 'Cost of goods', value: formatCurrency(slice.cost), color: slice.color },
        { label: 'Share of cost', value: formatPercent(slice.share, 1), muted: true },
      ]}
    />
  )
}

export function CostDistribution({ divisions }: { divisions: DivisionRow[] }) {
  const total = divisions.reduce((sum, division) => sum + division.cost, 0)
  const slices: CostSlice[] = divisions.map((division) => ({
    name: division.name,
    cost: division.cost,
    share: total > 0 ? (division.cost / total) * 100 : 0,
    color: divisionColor(division.name),
  }))

  return (
    <div className="flex h-full flex-col">
      <div className="relative mx-auto h-[176px] w-[176px]">
        <ChartContainer config={config} className="aspect-square h-full w-full">
          <PieChart>
            <ChartTooltip content={<CostTooltip />} />
            <Pie
              data={slices}
              dataKey="cost"
              nameKey="name"
              innerRadius={57}
              outerRadius={80}
              paddingAngle={2}
              cornerRadius={4}
              strokeWidth={0}
              isAnimationActive={false}
            >
              {slices.map((slice) => (
                <Cell key={slice.name} fill={slice.color} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[10px] leading-4 font-medium tracking-[0.07em] text-muted-foreground uppercase">
            Total cost
          </span>
          <span className="tnum mt-0.5 text-[16px] leading-5 font-semibold text-foreground">
            {formatCompactCurrency(total)}
          </span>
        </div>
      </div>

      <div className="mt-3 flex flex-col">
        {slices.map((slice) => (
          <div
            key={slice.name}
            className="flex items-center justify-between gap-3 border-t border-border/70 py-2 first:border-t-0"
          >
            <span className="flex min-w-0 items-center gap-2 text-[12.5px] text-foreground">
              <span
                className="size-2 shrink-0 rounded-[3px]"
                style={{ backgroundColor: slice.color }}
                aria-hidden="true"
              />
              <span className="truncate">{slice.name}</span>
            </span>
            <span className="flex shrink-0 items-baseline gap-2">
              <span className="tnum text-[12.5px] font-medium text-foreground">
                {formatCompactCurrency(slice.cost)}
              </span>
              <span className="tnum w-10 text-right text-[11px] text-muted-foreground">
                {formatPercent(slice.share, 0)}
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
