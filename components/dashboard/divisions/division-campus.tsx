'use client'

import { useMemo, useState } from 'react'
import { Panel } from '../ui/panel'
import { IsometricStage, StageBadge } from '../three/isometric-stage'
import {
  InteractiveGroup,
  Road,
  SelectionPad,
  StageBoard,
  Structure,
} from '../three/structures'
import {
  divisionSceneColor,
  marginSignalColor,
  useSceneTheme,
  type ScenePalette,
} from '../three/scene-theme'
import { StatusBadge } from '../ui/status-badge'
import { divisionColor } from '@/lib/dashboard/colors'
import {
  formatCurrency,
  formatPercent,
  formatPoints,
} from '@/lib/dashboard/format'
import type { DivisionRow } from '@/lib/dashboard/types'

const SPACING = 5.4
const BOARD_WIDTH = 20
const BOARD_DEPTH = 11

function sqrtHeight(value: number, max: number, min: number, maxHeight: number): number {
  if (max <= 0 || value <= 0) return min
  return min + (maxHeight - min) * Math.sqrt(Math.min(1, value / max))
}

function signalFor(palette: ScenePalette, margin: number, threshold: number) {
  const color = marginSignalColor(palette, margin, threshold)
  if (color === palette.positive) return 'positive' as const
  if (color === palette.warning) return 'warning' as const
  return 'negative' as const
}

function DivisionScene({
  divisions,
  threshold,
  focus,
  hoveredName,
  onHover,
  onToggle,
}: {
  divisions: DivisionRow[]
  threshold: number
  focus: string | null
  hoveredName: string | null
  onHover: (name: string | null) => void
  onToggle: (name: string) => void
}) {
  const { palette } = useSceneTheme()
  const maxSales = Math.max(...divisions.map((division) => division.sales), 1)

  return (
    <group>
      <StageBoard width={BOARD_WIDTH} depth={BOARD_DEPTH} gridStep={1.4} />
      <Road from={[-8.6, 3.4]} to={[8.6, 3.4]} width={0.9} />
      {divisions.map((division, index) => {
        const x = (index - (divisions.length - 1) / 2) * SPACING
        const height = sqrtHeight(division.sales, maxSales, 1.2, 4.6)
        const active = focus === division.name || hoveredName === division.name
        return (
          <InteractiveGroup
            key={division.name}
            position={[x, 0, -0.4]}
            active={active}
            lift={0.2}
            onHover={(hovering) => onHover(hovering ? division.name : null)}
            onClick={() => onToggle(division.name)}
          >
            <SelectionPad
              width={3.6}
              depth={3.0}
              active={focus === division.name || hoveredName === division.name}
              color={divisionSceneColor(palette, division.name)}
            />
            <Structure
              kind="factory"
              width={3.6}
              depth={3.0}
              height={height}
              color={divisionSceneColor(palette, division.name)}
              beaconColor={palette[signalFor(palette, division.margin, threshold)]}
            />
          </InteractiveGroup>
        )
      })}
    </group>
  )
}

export function DivisionCampus({
  divisions,
  threshold,
  focus,
  onToggle,
}: {
  divisions: DivisionRow[]
  threshold: number
  focus: string | null
  onToggle: (name: string) => void
}) {
  const [hoveredName, setHoveredName] = useState<string | null>(null)
  const hovered = useMemo(
    () => divisions.find((division) => division.name === hoveredName) ?? null,
    [divisions, hoveredName],
  )

  if (divisions.length === 0) return null

  const focused = focus ? divisions.find((division) => division.name === focus) : null
  const diagonal = (BOARD_WIDTH + BOARD_DEPTH) / Math.SQRT2

  return (
    <Panel
      title="Division factory campus"
      action={<StageBadge>3D</StageBadge>}
    >
      <IsometricStage
        ariaLabel={`Isometric division factory campus with ${divisions.length} buildings: ${divisions
          .map(
            (division) =>
              `${division.name} factory, revenue ${formatCurrency(division.sales)}, gross margin ${formatPercent(division.margin)}`,
          )
          .join('; ')}.`}
        heightClass="h-[clamp(440px,54vh,560px)]"
        frame={[diagonal + 2, diagonal * 0.59 + 6]}
        target={[0, 1.6, 0]}
        badge={
          <StageBadge tone="neutral">
            {divisions.length} {divisions.length === 1 ? 'division' : 'divisions'} in scope
          </StageBadge>
        }
        footer={
          <>
            <span>Height tracks revenue (√)</span>
            <span aria-hidden="true">·</span>
            <span>Beacon = margin vs {threshold}%</span>
            <span aria-hidden="true">·</span>
            <span>Click to focus</span>
          </>
        }
        overlay={
          hovered ? (
            <div className="glass-card absolute bottom-16 left-3 z-20 w-[240px] rounded-xl p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                  Division factory
                </span>
                <span
                  className="size-2 rounded-full"
                  style={{
                    backgroundColor:
                      hovered.margin >= threshold
                        ? 'var(--positive)'
                        : hovered.margin >= threshold - 10
                          ? 'var(--warning)'
                          : 'var(--negative)',
                  }}
                  aria-hidden="true"
                />
              </div>
              <div className="mt-0.5 flex items-center gap-2">
                <span
                  className="size-2.5 rounded-[3px]"
                  style={{ backgroundColor: divisionColor(hovered.name) }}
                  aria-hidden="true"
                />
                <span className="font-display text-[14px] leading-5 font-semibold text-foreground">
                  {hovered.name}
                </span>
              </div>
              <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
                {(
                  [
                    ['Revenue', formatCurrency(hovered.sales)],
                    ['Gross profit', formatCurrency(hovered.profit)],
                    ['Margin', formatPercent(hovered.margin)],
                    ['Revenue share', formatPercent(hovered.revenueShare)],
                    ['Profit share', formatPercent(hovered.profitShare)],
                    ['Share gap', formatPoints(hovered.imbalance)],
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
        <DivisionScene
          divisions={divisions}
          threshold={threshold}
          focus={focus}
          hoveredName={hoveredName}
          onHover={setHoveredName}
          onToggle={onToggle}
        />
      </IsometricStage>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
        {divisions.map((division) => (
          <button
            key={division.name}
            type="button"
            aria-pressed={focus === division.name}
            onClick={() => onToggle(division.name)}
            className={
              focus === division.name
                ? 'inline-flex items-center gap-1.5 rounded-full border border-primary/50 bg-brand-tint px-2.5 py-1 text-[11.5px] leading-4 font-medium text-brand transition-colors focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none'
                : 'inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[11.5px] leading-4 font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none'
            }
          >
            {division.name}
            <span className="tnum text-muted-foreground">{formatPercent(division.margin)}</span>
          </button>
        ))}
        {focused && focused.imbalanceFlag && (
          <StatusBadge tone="warning">Imbalance flag on {focused.name}</StatusBadge>
        )}
      </div>
    </Panel>
  )
}
