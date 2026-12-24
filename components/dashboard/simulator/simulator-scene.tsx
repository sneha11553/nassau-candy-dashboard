'use client'

import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { ChevronDown } from 'lucide-react'
import { Panel } from '../ui/panel'
import { DeltaPill } from '../ui/delta-pill'
import { IsometricStage, StageBadge } from '../three/isometric-stage'
import {
  InteractiveGroup,
  SelectionPad,
  StageBoard,
} from '../three/structures'
import { usePrefersReducedMotion, useSceneTheme } from '../three/scene-theme'
import {
  formatCurrency,
  formatPercent,
  formatPoints,
  formatSignedCurrency,
} from '@/lib/dashboard/format'
import type { SimulatorResult, SimulatorRow } from '@/lib/dashboard/types'

const SPACING = 2.2
const BOARD_DEPTH = 7
const MAX_SHOWN = 8

function heightFor(value: number, max: number): number {
  if (max <= 0) return 0.35
  return 0.45 + 3.95 * Math.sqrt(Math.max(0, value) / max)
}

function AnimatedColumn({
  x,
  z,
  width,
  depth,
  height,
  color,
  emissive,
  emissiveIntensity,
}: {
  x: number
  z: number
  width: number
  depth: number
  height: number
  color: string
  emissive: string
  emissiveIntensity: number
}) {
  const ref = useRef<THREE.Mesh>(null)
  const reduced = usePrefersReducedMotion()
  const initialised = useRef(false)

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh || initialised.current) return
    initialised.current = true
    mesh.scale.y = Math.max(0.001, height)
    mesh.position.y = mesh.scale.y / 2
  }, [height])

  useFrame((_, delta) => {
    const mesh = ref.current
    if (!mesh) return
    const next = reduced
      ? height
      : THREE.MathUtils.lerp(mesh.scale.y, height, Math.min(1, delta * 6.5))
    mesh.scale.y = Math.max(0.001, next)
    mesh.position.y = mesh.scale.y / 2
  })

  return (
    <mesh ref={ref} position={[x, height / 2, z]} castShadow receiveShadow>
      <boxGeometry args={[width, 1, depth]} />
      <meshStandardMaterial
        color={color}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
        roughness={0.45}
        metalness={0.18}
      />
    </mesh>
  )
}

function TwinScene({
  rows,
  hoveredName,
  selectedName,
  onHover,
  onSelect,
}: {
  rows: SimulatorRow[]
  hoveredName: string | null
  selectedName: string | null
  onHover: (name: string | null) => void
  onSelect: (name: string) => void
}) {
  const { palette } = useSceneTheme()
  const maxValue = Math.max(
    ...rows.map((row) => Math.max(row.profitNow, row.profitAfter)),
    1,
  )
  const boardWidth = rows.length * SPACING + 2.4

  return (
    <group>
      <StageBoard width={boardWidth} depth={BOARD_DEPTH} gridStep={1.25} />
      {rows.map((row, index) => {
        const x = (index - (rows.length - 1) / 2) * SPACING
        const active = hoveredName === row.name || selectedName === row.name
        const simulatedColor = row.change >= 0 ? palette.positive : palette.negative
        return (
          <InteractiveGroup
            key={row.name}
            position={[x, 0, 0]}
            active={active}
            lift={0.1}
            onHover={(hovering) => onHover(hovering ? row.name : null)}
            onClick={() => onSelect(row.name)}
          >
            <SelectionPad
              width={SPACING * 0.84}
              depth={2.1}
              active={active}
              color={simulatedColor}
            />
            <AnimatedColumn
              x={0}
              z={-0.62}
              width={0.86}
              depth={1.05}
              height={heightFor(row.profitNow, maxValue)}
              color={palette.detail}
              emissive={palette.detail}
              emissiveIntensity={0.06}
            />
            <AnimatedColumn
              x={0}
              z={0.62}
              width={0.86}
              depth={1.05}
              height={heightFor(row.profitAfter, maxValue)}
              color={simulatedColor}
              emissive={simulatedColor}
              emissiveIntensity={0.2}
            />
          </InteractiveGroup>
        )
      })}
    </group>
  )
}

export function SimulatorScene({
  simulation,
  hasScenario,
}: {
  simulation: SimulatorResult
  hasScenario: boolean
}) {
  const [hoveredName, setHoveredName] = useState<string | null>(null)
  const [selectedName, setSelectedName] = useState<string | null>(null)

  const rows = useMemo(() => {
    const sorted = [...simulation.rows].sort((a, b) => b.profitAfter - a.profitAfter)
    const affected = sorted.filter((row) => row.affected)
    if (hasScenario && affected.length > 0 && affected.length <= MAX_SHOWN) return affected
    return sorted.slice(0, MAX_SHOWN)
  }, [simulation.rows, hasScenario])

  if (rows.length === 0) return null

  const selected = rows.find((row) => row.name === selectedName) ?? rows[0]
  const hovered = hoveredName ? (rows.find((row) => row.name === hoveredName) ?? null) : null
  const boardWidth = rows.length * SPACING + 2.4
  const diagonal = (boardWidth + BOARD_DEPTH) / Math.SQRT2
  const changePct =
    selected.profitNow !== 0
      ? ((selected.profitAfter - selected.profitNow) / Math.abs(selected.profitNow)) * 100
      : null

  return (
    <Panel
      title="3D scenario twin"
      action={
        <StageBadge tone="simulated">Simulated — not actual history</StageBadge>
      }
    >
      <div className="flex flex-col gap-3">
        <IsometricStage
          ariaLabel={`3D what-if comparison of today versus simulated gross profit for ${rows.length} products. Total gross profit today ${formatCurrency(simulation.totals.profitNow)}, simulated ${formatCurrency(simulation.totals.profitAfter)}, change ${formatSignedCurrency(simulation.totals.change)}.${hasScenario ? '' : ' All scenario drivers are at zero, so simulated values equal today.'}`}
          heightClass="h-[clamp(360px,42vh,500px)]"
          frame={[diagonal + 1.8, diagonal * 0.59 + 5.8]}
          target={[0, 1.5, 0]}
          badge={
            <StageBadge tone={hasScenario ? 'simulated' : 'neutral'}>
              {hasScenario
                ? 'Scenario active — simulated values are not actual'
                : 'Sliders at 0% — simulated equals today'}
            </StageBadge>
          }
          footer={
            <>
              <span>Muted bar = today (actual)</span>
              <span aria-hidden="true">·</span>
              <span>Coloured bar = simulated</span>
              <span aria-hidden="true">·</span>
              <span>Height tracks gross profit (√)</span>
              <span aria-hidden="true">·</span>
              <span>Green up / red down</span>
            </>
          }
          overlay={
            hovered ? (
              <div className="glass-card absolute bottom-16 left-3 z-20 w-[244px] rounded-xl p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                    Scenario twin
                  </span>
                  <span
                    className={
                      hovered.affected
                        ? 'rounded-full bg-brand-tint px-2 py-0.5 text-[10.5px] leading-4 font-medium text-brand'
                        : 'rounded-full bg-muted px-2 py-0.5 text-[10.5px] leading-4 font-medium text-muted-foreground'
                    }
                  >
                    {hovered.affected ? 'Affected' : 'Not affected'}
                  </span>
                </div>
                <div className="mt-0.5 font-display text-[13.5px] leading-5 font-semibold text-foreground">
                  {hovered.name}
                </div>
                <div className="text-[11px] leading-4 text-muted-foreground">
                  {hovered.division}
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
                  {(
                    [
                      ['Profit today', formatCurrency(hovered.profitNow)],
                      ['Simulated profit', formatCurrency(hovered.profitAfter)],
                      ['Change', formatSignedCurrency(hovered.change)],
                      ['Margin today', formatPercent(hovered.marginNow)],
                      ['Simulated margin', formatPercent(hovered.marginAfter)],
                      ['Margin shift', formatPoints(hovered.marginAfter - hovered.marginNow)],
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
          <TwinScene
            rows={rows}
            hoveredName={hoveredName}
            selectedName={selected.name}
            onHover={setHoveredName}
            onSelect={setSelectedName}
          />
        </IsometricStage>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <label className="flex items-center gap-2">
            <span className="text-[11.5px] leading-4 font-medium text-muted-foreground">
              Inspect product
            </span>
            <span className="relative">
              <select
                value={selected.name}
                onChange={(event) => setSelectedName(event.target.value)}
                className="h-8 w-full min-w-[240px] appearance-none rounded-lg border border-border bg-card pr-7 pl-2.5 text-[12.5px] leading-5 font-medium text-foreground transition-colors hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none"
              >
                {rows.map((row) => (
                  <option key={row.name} value={row.name}>
                    {row.name}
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

        <div className="rounded-lg border border-dashed border-primary/40 bg-card p-4 shadow-panel">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-[14px] leading-5 font-semibold text-foreground">
                  {selected.name}
                </span>
                <StageBadge tone="simulated">Simulated</StageBadge>
              </div>
              <div className="mt-0.5 text-[11.5px] leading-4 text-muted-foreground">
                {selected.division}
                <span aria-hidden="true"> · </span>
                {selected.affected
                  ? 'included in the active scenario'
                  : 'not affected by the current product selection'}
              </div>
            </div>
            {hasScenario && (
              <span className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                <DeltaPill value={changePct} />
                simulated vs today
              </span>
            )}
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-border pt-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="min-w-0">
              <dt className="text-[10.5px] leading-4 font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Profit today
              </dt>
              <dd className="tnum mt-0.5 text-[15px] leading-5 font-semibold text-foreground">
                {formatCurrency(selected.profitNow)}
              </dd>
              <dd className="text-[11px] leading-4 text-muted-foreground">Actual</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[10.5px] leading-4 font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Simulated profit
              </dt>
              <dd className="tnum mt-0.5 text-[15px] leading-5 font-semibold text-brand">
                {formatCurrency(selected.profitAfter)}
              </dd>
              <dd className="text-[11px] leading-4 text-muted-foreground">Not actual</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[10.5px] leading-4 font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Change
              </dt>
              <dd
                className={
                  selected.change > 0.005
                    ? 'tnum mt-0.5 text-[15px] leading-5 font-semibold text-positive'
                    : selected.change < -0.005
                      ? 'tnum mt-0.5 text-[15px] leading-5 font-semibold text-negative'
                      : 'tnum mt-0.5 text-[15px] leading-5 font-semibold text-foreground'
                }
              >
                {formatSignedCurrency(selected.change)}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[10.5px] leading-4 font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Revenue
              </dt>
              <dd className="tnum mt-0.5 text-[15px] leading-5 font-semibold text-foreground">
                {formatCurrency(selected.newSales)}
              </dd>
              <dd className="text-[11px] leading-4 text-muted-foreground">
                vs {formatCurrency(selected.sales)} today
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[10.5px] leading-4 font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Margin today
              </dt>
              <dd className="tnum mt-0.5 text-[15px] leading-5 font-semibold text-foreground">
                {formatPercent(selected.marginNow)}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[10.5px] leading-4 font-medium tracking-[0.03em] text-muted-foreground uppercase">
                Simulated margin
              </dt>
              <dd className="tnum mt-0.5 text-[15px] leading-5 font-semibold text-brand">
                {formatPercent(selected.marginAfter)}
              </dd>
              <dd className="text-[11px] leading-4 text-muted-foreground">
                {formatPoints(selected.marginAfter - selected.marginNow)} shift
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </Panel>
  )
}
