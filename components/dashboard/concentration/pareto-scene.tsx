'use client'

import { useMemo, useState } from 'react'
import * as THREE from 'three'
import { RoundedBox } from '../three/rounded-box'
import { useDashboardReady } from '../dashboard-provider'
import { NoDataState } from '../no-data'
import { Panel } from '../ui/panel'
import { Segmented } from '../ui/segmented'
import { IsometricStage, StageBadge } from '../three/isometric-stage'
import {
  CurveSegment,
  InteractiveGroup,
  SelectionPad,
  StageBoard,
} from '../three/structures'
import { useSceneTheme } from '../three/scene-theme'
import { ProductPicker, SceneDetailCard } from '../three/scene-controls'
import { computePareto } from '@/lib/dashboard/metrics'
import {
  formatCompactCurrency,
  formatCurrency,
  formatPercent,
} from '@/lib/dashboard/format'
import type { ParetoPoint, ProductRow } from '@/lib/dashboard/types'

const BOARD_WIDTH = 20
const BOARD_DEPTH = 9
const MAX_HEIGHT = 4.4
const CURVE_BASE = 0.18
const CURVE_SPAN = 4.95
const CURVE_Z = 1.4

function ParetoSkyline({
  points,
  spacing,
  barWidth,
  hoveredName,
  selectedName,
  onHover,
  onSelect,
}: {
  points: ParetoPoint[]
  spacing: number
  barWidth: number
  hoveredName: string | null
  selectedName: string | null
  onHover: (name: string | null) => void
  onSelect: (name: string) => void
}) {
  const { palette } = useSceneTheme()
  const maxValue = Math.max(...points.map((point) => point.value), 1)

  const markers = useMemo(() => {
    const count = points.length
    return points.map((point, index) => {
      const x = (index - (count - 1) / 2) * spacing
      const clamp = Math.min(100, Math.max(0, point.cumulative))
      return {
        point,
        x,
        y: CURVE_BASE + (clamp / 100) * CURVE_SPAN,
        vector: new THREE.Vector3(x, CURVE_BASE + (clamp / 100) * CURVE_SPAN, CURVE_Z),
      }
    })
  }, [points, spacing])

  const thresholdLevel = CURVE_BASE + 0.8 * CURVE_SPAN
  const vitalLast = markers[Math.max(0, points.filter((p) => p.inVitalFew).length - 1)]
  const cutoffX = vitalLast ? (vitalLast.x + spacing / 2) : 0

  return (
    <group>
      <StageBoard width={BOARD_WIDTH} depth={BOARD_DEPTH} gridStep={1.25} />

      {markers.map(({ point, x, y }) => {
        const height = Math.max(0.35, (point.value / maxValue) * MAX_HEIGHT)
        const active = hoveredName === point.name || selectedName === point.name
        const color = point.inVitalFew ? palette.accent : palette.detail
        return (
          <InteractiveGroup
            key={point.name}
            position={[x, 0, 0]}
            active={active}
            lift={0.18}
            onHover={(hovering) => onHover(hovering ? point.name : null)}
            onClick={() => onSelect(point.name)}
          >
            <SelectionPad
              width={spacing * 0.82}
              depth={1.6}
              active={active}
              color={point.inVitalFew ? palette.accent : palette.accent2}
            />
            <RoundedBox
              args={[barWidth, height, 1.1]}
              radius={Math.min(0.14, height / 2.4)}
              smoothness={3}
              position={[0, height / 2, 0]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial
                color={color}
                emissive={point.inVitalFew ? palette.accent : color}
                emissiveIntensity={point.inVitalFew ? 0.16 : 0.04}
                roughness={0.42}
                metalness={0.2}
              />
            </RoundedBox>
            <mesh position={[0, y, CURVE_Z]}>
              <sphereGeometry args={[0.075, 16, 16]} />
              <meshStandardMaterial
                color={palette.accent2}
                emissive={palette.accent2}
                emissiveIntensity={0.5}
                roughness={0.35}
              />
            </mesh>
          </InteractiveGroup>
        )
      })}

      {markers.slice(1).map((marker, index) => (
        <CurveSegment
          key={marker.point.name}
          from={markers[index].vector}
          to={marker.vector}
          color={palette.accent2}
        />
      ))}

      {/* 80% level */}
      <group position={[0, thresholdLevel, CURVE_Z]}>
        <mesh>
          <boxGeometry args={[BOARD_WIDTH - 2.4, 0.035, 0.06]} />
          <meshBasicMaterial color={palette.warning} transparent opacity={0.85} />
        </mesh>
        {[-7.6, 0, 7.6].map((x) => (
          <mesh key={x} position={[x, 0, 0]}>
            <boxGeometry args={[0.28, 0.05, 0.16]} />
            <meshBasicMaterial color={palette.warning} transparent opacity={0.7} />
          </mesh>
        ))}
      </group>

      {/* vital-few cutoff on the floor */}
      {cutoffX < (BOARD_WIDTH - 2.4) / 2 - 0.4 && (
        <mesh position={[cutoffX, 0.045, 0]}>
          <boxGeometry args={[0.07, 0.05, 2.1]} />
          <meshBasicMaterial color={palette.accent} transparent opacity={0.85} />
        </mesh>
      )}
    </group>
  )
}

export function ParetoScene({
  metric,
  onMetricChange,
  threshold,
}: {
  metric: 'profit' | 'sales'
  onMetricChange: (metric: 'profit' | 'sales') => void
  threshold: number
}) {
  const { view } = useDashboardReady()
  const [hoveredName, setHoveredName] = useState<string | null>(null)
  const [selectedName, setSelectedName] = useState<string | null>(null)

  const products = view.products
  const pareto = useMemo(() => computePareto(products, metric), [products, metric])
  const points = pareto.points
  const metricLabel = metric === 'profit' ? 'gross profit' : 'revenue'

  if (view.rows.length === 0 || points.length === 0) return <NoDataState />

  const sortedProducts = [...products].sort((a, b) => b[metric] - a[metric])
  const selected =
    products.find((product) => product.name === selectedName) ?? sortedProducts[0]
  const hoveredPoint = hoveredName
    ? (points.find((point) => point.name === hoveredName) ?? null)
    : null
  const spacing = points.length > 1 ? Math.min(1.18, 17.2 / (points.length - 1)) : 1.18
  const barWidth = Math.max(0.42, spacing * 0.56)
  const diagonal = (BOARD_WIDTH + BOARD_DEPTH) / Math.SQRT2
  const finalizedProduct: ProductRow = selected

  return (
    <Panel
      title="Isometric Pareto skyline"
      action={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <StageBadge>3D</StageBadge>
          <Segmented
            ariaLabel="3D Pareto metric"
            value={metric}
            onChange={onMetricChange}
            options={[
              { value: 'profit', label: 'Profit' },
              { value: 'sales', label: 'Revenue' },
            ]}
          />
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <IsometricStage
          ariaLabel={`Isometric 3D Pareto chart of ${points.length} products ranked by ${metricLabel}. The top ${pareto.needed} products reach 80% of total ${metricLabel} (${formatCompactCurrency(pareto.total)}).`}
          heightClass="h-[clamp(440px,54vh,560px)]"
          frame={[diagonal + 2, diagonal * 0.59 + 5.6]}
          target={[0, 1.8, 0]}
          badge={
            <StageBadge tone="neutral">
              {pareto.needed} of {points.length} products = 80% of {metric === 'profit' ? 'profit' : 'revenue'}
            </StageBadge>
          }
          footer={
            <>
              <span>Height tracks {metricLabel}</span>
              <span aria-hidden="true">·</span>
              <span>Line = cumulative share</span>
              <span aria-hidden="true">·</span>
              <span>Amber level = 80%</span>
              <span aria-hidden="true">·</span>
              <span>Accent bars = vital few</span>
            </>
          }
          overlay={
            hoveredPoint ? (
              <div className="glass-card absolute bottom-16 left-3 z-20 w-[236px] rounded-xl p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                    Rank #{hoveredPoint.rank}
                  </span>
                  {hoveredPoint.inVitalFew && (
                    <span className="rounded-full bg-brand-tint px-2 py-0.5 text-[10.5px] leading-4 font-medium text-brand">
                      Vital few
                    </span>
                  )}
                </div>
                <div className="mt-0.5 font-display text-[13.5px] leading-5 font-semibold text-foreground">
                  {hoveredPoint.name}
                </div>
                <div className="text-[11px] leading-4 text-muted-foreground">
                  {hoveredPoint.division}
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
                  {(
                    [
                      [
                        metric === 'profit' ? 'Gross profit' : 'Revenue',
                        formatCurrency(hoveredPoint.value),
                      ],
                      ['Share of total', formatPercent(hoveredPoint.share)],
                      ['Cumulative share', formatPercent(hoveredPoint.cumulative)],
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
          <ParetoSkyline
            points={points}
            spacing={spacing}
            barWidth={barWidth}
            hoveredName={hoveredName}
            selectedName={finalizedProduct?.name ?? null}
            onHover={setHoveredName}
            onSelect={setSelectedName}
          />
        </IsometricStage>

        <ProductPicker
          products={sortedProducts}
          value={finalizedProduct.name}
          onChange={setSelectedName}
          className="w-full sm:w-auto sm:min-w-[320px]"
        />
        <SceneDetailCard product={finalizedProduct} threshold={threshold} />
      </div>
    </Panel>
  )
}
