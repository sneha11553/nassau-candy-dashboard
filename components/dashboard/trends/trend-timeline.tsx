'use client'

import { useMemo, useState } from 'react'
import * as THREE from 'three'
import { ChevronDown } from 'lucide-react'
import { RoundedBox } from '../three/rounded-box'
import { useDashboardReady } from '../dashboard-provider'
import { Panel } from '../ui/panel'
import { DeltaPill } from '../ui/delta-pill'
import { IsometricStage, StageBadge } from '../three/isometric-stage'
import {
  CurveSegment,
  InteractiveGroup,
  SelectionPad,
  StageBoard,
} from '../three/structures'
import { useSceneTheme } from '../three/scene-theme'
import { relativeChange } from '@/lib/dashboard/metrics'
import {
  formatCurrency,
  formatMonthLong,
  formatNumber,
  formatPercent,
  formatPoints,
} from '@/lib/dashboard/format'
import type { MonthlyPoint } from '@/lib/dashboard/types'

const BOARD_DEPTH = 7.5
const MAX_HEIGHT = 4.4
const CURVE_BASE = 0.25
const CURVE_SPAN = 4.8
const CURVE_Z = 1.2

function clampPct(value: number): number {
  return Math.min(100, Math.max(0, value))
}

function TimelineScene({
  monthly,
  spacing,
  barWidth,
  boardWidth,
  threshold,
  hoveredMonth,
  selectedMonth,
  onHover,
  onSelect,
}: {
  monthly: MonthlyPoint[]
  spacing: number
  barWidth: number
  boardWidth: number
  threshold: number
  hoveredMonth: string | null
  selectedMonth: string
  onHover: (month: string | null) => void
  onSelect: (month: string) => void
}) {
  const { palette } = useSceneTheme()
  const maxSales = Math.max(...monthly.map((point) => point.sales), 1)

  const markers = useMemo(() => {
    const count = monthly.length
    return monthly.map((point, index) => {
      const x = (index - (count - 1) / 2) * spacing
      const y = CURVE_BASE + (clampPct(point.margin) / 100) * CURVE_SPAN
      return { point, x, y, vector: new THREE.Vector3(x, y, CURVE_Z) }
    })
  }, [monthly, spacing])

  const thresholdY = CURVE_BASE + (clampPct(threshold) / 100) * CURVE_SPAN
  const showThreshold = threshold > 0 && threshold < 100

  return (
    <group>
      <StageBoard width={boardWidth} depth={BOARD_DEPTH} gridStep={1.25} />

      {markers.map(({ point, x }) => {
        const active = hoveredMonth === point.month || selectedMonth === point.month
        const revenueHeight = Math.max(0.12, (point.sales / maxSales) * MAX_HEIGHT)
        const profitHeight = Math.max(0.1, (point.profit / maxSales) * MAX_HEIGHT)
        return (
          <InteractiveGroup
            key={point.month}
            position={[x, 0, 0]}
            active={active}
            lift={0.12}
            onHover={(hovering) => onHover(hovering ? point.month : null)}
            onClick={() => onSelect(point.month)}
          >
            <SelectionPad
              width={spacing * 0.86}
              depth={2}
              active={active}
              color={palette.accent}
            />
            <RoundedBox
              args={[barWidth, revenueHeight, 0.5]}
              radius={Math.min(0.09, revenueHeight / 2.5)}
              smoothness={3}
              position={[0, revenueHeight / 2, -0.33]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial
                color={palette.accent}
                emissive={palette.accent}
                emissiveIntensity={0.12}
                roughness={0.42}
                metalness={0.18}
              />
            </RoundedBox>
            <RoundedBox
              args={[barWidth, profitHeight, 0.5]}
              radius={Math.min(0.09, profitHeight / 2.5)}
              smoothness={3}
              position={[0, profitHeight / 2, 0.33]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial
                color={palette.positive}
                emissive={palette.positive}
                emissiveIntensity={0.12}
                roughness={0.42}
                metalness={0.18}
              />
            </RoundedBox>
          </InteractiveGroup>
        )
      })}

      {markers.map(({ point, x, y }) => (
        <mesh key={point.month} position={[x, y, CURVE_Z]}>
          <sphereGeometry args={[0.078, 16, 16]} />
          <meshStandardMaterial
            color={palette.accent2}
            emissive={palette.accent2}
            emissiveIntensity={0.52}
            roughness={0.35}
          />
        </mesh>
      ))}

      {markers.slice(1).map((marker, index) => (
        <CurveSegment
          key={marker.point.month}
          from={markers[index].vector}
          to={marker.vector}
          color={palette.accent2}
        />
      ))}

      {showThreshold && (
        <group position={[0, thresholdY, CURVE_Z]}>
          <mesh>
            <boxGeometry args={[boardWidth - 2.2, 0.035, 0.06]} />
            <meshBasicMaterial color={palette.warning} transparent opacity={0.8} />
          </mesh>
          {[-0.38, -0.19, 0, 0.19, 0.38].map((fraction) => (
            <mesh key={fraction} position={[fraction * (boardWidth - 2.2), 0, 0]}>
              <boxGeometry args={[0.3, 0.05, 0.16]} />
              <meshBasicMaterial color={palette.warning} transparent opacity={0.65} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  )
}

export function TrendTimeline() {
  const { filters, view } = useDashboardReady()
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null)
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null)
  const monthly = view.monthly
  const threshold = filters.marginThreshold
  const lineCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const row of view.rows) {
      const month = row.date.slice(0, 7)
      counts.set(month, (counts.get(month) ?? 0) + 1)
    }
    return counts
  }, [view.rows])

  const activeMonth =
    monthly.find((point) => point.month === selectedMonth)?.month ??
    monthly[monthly.length - 1]?.month ??
    ''
  const activeIndex = monthly.findIndex((point) => point.month === activeMonth)
  const point = monthly[activeIndex]
  const previous = activeIndex > 0 ? monthly[activeIndex - 1] : null
  const hovered = hoveredMonth
    ? (monthly.find((entry) => entry.month === hoveredMonth) ?? null)
    : null

  if (monthly.length === 0 || !point) return null

  const spacing = monthly.length > 1 ? Math.min(1.08, 17.2 / (monthly.length - 1)) : 1.08
  const barWidth = Math.max(0.28, spacing * 0.34)
  const boardWidth = (monthly.length - 1) * spacing + 2.9
  const diagonal = (boardWidth + BOARD_DEPTH) / Math.SQRT2
  const revenueChange = previous ? relativeChange(point.sales, previous.sales) : null
  const profitChange = previous ? relativeChange(point.profit, previous.profit) : null
  const marginChange = previous ? point.margin - previous.margin : null

  return (
    <Panel
      title="Animated 3D trend timeline"
      action={<StageBadge>3D</StageBadge>}
    >
      <div className="flex flex-col gap-3">
        <IsometricStage
          ariaLabel={`3D monthly timeline for ${monthly.length} months from ${formatMonthLong(monthly[0].month)} to ${formatMonthLong(monthly[monthly.length - 1].month)}. Gross profit peaks at ${formatCurrency(Math.max(...monthly.map((m) => m.profit)))} and margin ranges from ${formatPercent(Math.min(...monthly.map((m) => m.margin)))} to ${formatPercent(Math.max(...monthly.map((m) => m.margin)))}.`}
          heightClass="h-[clamp(440px,54vh,560px)]"
          frame={[diagonal + 2, diagonal * 0.59 + 5.8]}
          target={[0, 1.7, 0]}
          badge={
            <StageBadge tone="neutral">
              {monthly.length} {monthly.length === 1 ? 'month' : 'months'} · {formatMonthLong(monthly[0].month)} – {formatMonthLong(monthly[monthly.length - 1].month)}
            </StageBadge>
          }
          footer={
            <>
              <span>Accent bars = revenue</span>
              <span aria-hidden="true">·</span>
              <span>Green bars = gross profit</span>
              <span aria-hidden="true">·</span>
              <span>Line = margin</span>
              <span aria-hidden="true">·</span>
              <span>Amber = {threshold}% threshold</span>
            </>
          }
          overlay={
            hovered ? (
              <div className="glass-card absolute bottom-16 left-3 z-20 w-[236px] rounded-xl p-3.5">
                <div className="text-[10.5px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                  Month
                </div>
                <div className="mt-0.5 font-display text-[13.5px] leading-5 font-semibold text-foreground">
                  {formatMonthLong(hovered.month)}
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
                  {(
                    [
                      ['Revenue', formatCurrency(hovered.sales)],
                      ['Gross profit', formatCurrency(hovered.profit)],
                      ['Total cost', formatCurrency(hovered.cost)],
                      ['Gross margin', formatPercent(hovered.margin)],
                      ['Units', formatNumber(hovered.units)],
                      ['Order lines', formatNumber(lineCounts.get(hovered.month) ?? 0)],
                    ] as const
                  ).map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dt className="text-[10.5px] leading-4 text-muted-foreground">{label}</dt>
                      <dd className="tnum truncate text-[12px] leading-5 font-semibold text-foreground">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null
          }
        >
          <TimelineScene
            monthly={monthly}
            spacing={spacing}
            barWidth={barWidth}
            boardWidth={boardWidth}
            threshold={threshold}
            hoveredMonth={hoveredMonth}
            selectedMonth={activeMonth}
            onHover={setHoveredMonth}
            onSelect={setSelectedMonth}
          />
        </IsometricStage>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <label className="flex items-center gap-2">
            <span className="text-[11.5px] leading-4 font-medium text-muted-foreground">
              Inspect month
            </span>
            <span className="relative">
              <select
                value={activeMonth}
                onChange={(event) => setSelectedMonth(event.target.value)}
                className="h-8 w-full min-w-[200px] appearance-none rounded-lg border border-border bg-card pr-7 pl-2.5 text-[12.5px] leading-5 font-medium text-foreground transition-colors hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none"
              >
                {monthly.map((entry) => (
                  <option key={entry.month} value={entry.month}>
                    {formatMonthLong(entry.month)}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
            </span>
          </label>
        </div>

        <div className="rounded-lg border border-border bg-card p-4 shadow-panel">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <div>
              <div className="font-display text-[14px] leading-5 font-semibold text-foreground">
                {formatMonthLong(point.month)}
              </div>
              <div className="mt-0.5 text-[11.5px] leading-4 text-muted-foreground">
                Actual monthly result within the current filters
                {previous ? ` · compared with ${formatMonthLong(previous.month)}` : ''}
              </div>
            </div>
            {monthly.length > 1 && activeIndex < monthly.length - 1 && (
              <span className="text-[11px] leading-4 text-muted-foreground">
                Showing an earlier month — use the picker to jump to the latest.
              </span>
            )}
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-3 sm:grid-cols-3 lg:grid-cols-5">
            <div className="min-w-0">
              <dt className="text-[10.5px] leading-4 font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Revenue
              </dt>
              <dd className="tnum mt-0.5 text-[15px] leading-5 font-semibold text-foreground">
                {formatCurrency(point.sales)}
              </dd>
              {previous && (
                <dd className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <DeltaPill value={revenueChange} />
                  <span>MoM</span>
                </dd>
              )}
            </div>
            <div className="min-w-0">
              <dt className="text-[10.5px] leading-4 font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Total cost
              </dt>
              <dd className="tnum mt-0.5 text-[15px] leading-5 font-semibold text-foreground">
                {formatCurrency(point.cost)}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[10.5px] leading-4 font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Gross profit
              </dt>
              <dd className="tnum mt-0.5 text-[15px] leading-5 font-semibold text-foreground">
                {formatCurrency(point.profit)}
              </dd>
              {previous && (
                <dd className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <DeltaPill value={profitChange} />
                  <span>MoM</span>
                </dd>
              )}
            </div>
            <div className="min-w-0">
              <dt className="text-[10.5px] leading-4 font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Gross margin
              </dt>
              <dd
                className={
                  point.margin < threshold
                    ? 'tnum mt-0.5 text-[15px] leading-5 font-semibold text-negative'
                    : 'tnum mt-0.5 text-[15px] leading-5 font-semibold text-foreground'
                }
              >
                {formatPercent(point.margin)}
              </dd>
              {previous && marginChange !== null && (
                <dd className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <DeltaPill value={marginChange} kind="points" />
                  <span>MoM</span>
                </dd>
              )}
            </div>
            <div className="min-w-0">
              <dt className="text-[10.5px] leading-4 font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Units sold
              </dt>
              <dd className="tnum mt-0.5 text-[15px] leading-5 font-semibold text-foreground">
                {formatNumber(point.units)}
              </dd>
              <dd className="mt-1 text-[11px] leading-4 text-muted-foreground">
                {formatPoints(point.margin - threshold)} vs threshold
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </Panel>
  )
}
