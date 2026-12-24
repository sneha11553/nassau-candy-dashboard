'use client'

import { useMemo, useState } from 'react'
import * as THREE from 'three'
import { useDashboardReady } from '../dashboard-provider'
import { NoDataState } from '../no-data'
import { Panel } from '../ui/panel'
import { IsometricStage, StageBadge } from '../three/isometric-stage'
import {
  InteractiveGroup,
  StageBoard,
} from '../three/structures'
import { useSceneTheme, type ScenePalette } from '../three/scene-theme'
import {
  ProductPicker,
  SceneDetailCard,
  productMetricValue,
} from '../three/scene-controls'
import { ACTION_ORDER } from '@/lib/dashboard/colors'
import { formatPercent } from '@/lib/dashboard/format'
import type { ActionNeeded, ProductRow } from '@/lib/dashboard/types'
import { cn } from '@/lib/utils'

export type ScatterAxis = 'ratio' | 'cost'

const BOARD_WIDTH = 18
const BOARD_DEPTH = 7
const SPAN_X = 15
const SPAN_Z = 5.5

function actionSceneColor(palette: ScenePalette, action: ActionNeeded): string {
  switch (action) {
    case 'Maintain':
      return palette.accent
    case 'Repricing':
      return palette.warning
    case 'Cost Renegotiation':
      return palette.accent2
    case 'Discontinuation Review':
      return palette.negative
  }
}

function ScatterScene({
  points,
  threshold,
  marginMin,
  marginMax,
  hoveredName,
  selectedName,
  onHover,
  onSelect,
}: {
  points: {
    product: ProductRow
    position: [number, number]
    radius: number
    height: number
    below: boolean
  }[]
  threshold: number
  marginMin: number
  marginMax: number
  hoveredName: string | null
  selectedName: string | null
  onHover: (name: string | null) => void
  onSelect: (product: ProductRow) => void
}) {
  const { palette } = useSceneTheme()
  const clampedThreshold = Math.min(marginMax, Math.max(marginMin, threshold))
  const thresholdZ =
    SPAN_Z / 2 -
    ((clampedThreshold - marginMin) / (marginMax - marginMin)) * SPAN_Z

  return (
    <group>
      <StageBoard width={BOARD_WIDTH} depth={BOARD_DEPTH} gridStep={1.25} />

      {/* chart axes */}
      <mesh position={[0, 0.04, -SPAN_Z / 2 - 0.35]} receiveShadow>
        <boxGeometry args={[SPAN_X + 1.2, 0.05, 0.09]} />
        <meshStandardMaterial color={palette.detail} roughness={0.6} metalness={0.2} />
      </mesh>
      <mesh position={[-SPAN_X / 2 - 0.45, 0.04, 0]} receiveShadow>
        <boxGeometry args={[0.09, 0.05, SPAN_Z + 1.2]} />
        <meshStandardMaterial color={palette.detail} roughness={0.6} metalness={0.2} />
      </mesh>

      {/* threshold line */}
      <group position={[0, 0.05, thresholdZ]}>
        <mesh>
          <boxGeometry args={[SPAN_X + 0.6, 0.04, 0.07]} />
          <meshBasicMaterial color={palette.warning} transparent opacity={0.85} />
        </mesh>
        {[-6.8, -3.4, 0, 3.4, 6.8].map((x) => (
          <mesh key={x} position={[x, 0.05, 0]}>
            <boxGeometry args={[0.5, 0.03, 0.2]} />
            <meshBasicMaterial color={palette.warning} transparent opacity={0.45} />
          </mesh>
        ))}
      </group>

      {points.map(({ product, position, radius, height, below }) => {
        const active = hoveredName === product.name || selectedName === product.name
        const color = actionSceneColor(palette, product.action)
        return (
          <InteractiveGroup
            key={product.name}
            position={[position[0], 0, position[1]]}
            active={active}
            lift={0.3}
            onHover={(hovering) => onHover(hovering ? product.name : null)}
            onClick={() => onSelect(product)}
          >
            {active && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
                <ringGeometry args={[radius + 0.16, radius + 0.26, 40]} />
                <meshBasicMaterial
                  color={color}
                  transparent
                  opacity={0.9}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}
            {below && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
                <ringGeometry args={[radius + 0.06, radius + 0.13, 36]} />
                <meshBasicMaterial
                  color={palette.negative}
                  transparent
                  opacity={0.7}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}

            <mesh position={[0, height / 2, 0]} castShadow>
              <cylinderGeometry args={[0.035, 0.045, height, 10]} />
              <meshStandardMaterial color={palette.detail} roughness={0.6} metalness={0.25} />
            </mesh>

            <mesh position={[0, height + radius * 0.55, 0]} castShadow>
              <sphereGeometry args={[radius, 24, 24]} />
              <meshStandardMaterial
                color={color}
                emissive={below ? palette.negative : color}
                emissiveIntensity={below ? 0.35 : 0.14}
                roughness={0.35}
                metalness={0.15}
              />
            </mesh>
          </InteractiveGroup>
        )
      })}
    </group>
  )
}

export function CostMarginScene({
  axis,
  threshold,
}: {
  axis: ScatterAxis
  threshold: number
}) {
  const { view } = useDashboardReady()
  const [hoveredName, setHoveredName] = useState<string | null>(null)
  const [selectedName, setSelectedName] = useState<string | null>(null)

  const products = useMemo(
    () => [...view.products].sort((a, b) => b.sales - a.sales),
    [view.products],
  )

  const margins = products.map((product) => product.margin)
  const marginMin = Math.max(0, Math.floor(Math.min(...margins) / 10) * 10 - 5)
  const marginMax = Math.min(100, Math.ceil(Math.max(...margins, 1) / 10) * 10 + 5)

  const points = useMemo(() => {
    const maxCost = Math.max(...products.map((product) => product.cost), 1)
    const ratios = products.map((product) => product.costSalesRatio * 100)
    const ratioMin = Math.max(0, Math.floor(Math.min(...ratios) / 10) * 10 - 5)
    const ratioMax = Math.min(100, Math.ceil(Math.max(...ratios, 1) / 10) * 10 + 5)
    const xMin = axis === 'ratio' ? ratioMin : 0
    const xMax =
      axis === 'ratio' ? ratioMax : Math.ceil((maxCost * 1.05) / 1000) * 1000
    const xSpan = Math.max(1, xMax - xMin)
    const marginSpan = Math.max(1, marginMax - marginMin)
    const maxRevenue = Math.max(...products.map((product) => product.sales), 1)
    return products.map((product) => {
      const xValue = axis === 'ratio' ? product.costSalesRatio * 100 : product.cost
      const x =
        -SPAN_X / 2 +
        Math.min(1, Math.max(0, (xValue - xMin) / xSpan)) * SPAN_X
      const z =
        SPAN_Z / 2 -
        ((Math.min(marginMax, Math.max(marginMin, product.margin)) - marginMin) /
          marginSpan) *
          SPAN_Z
      const share = Math.max(0, product.sales) / maxRevenue
      const weight = Math.sqrt(share)
      const radius = 0.18 + 0.24 * weight
      const height = 0.55 + 3.4 * share
      return {
        product,
        position: [x, z] as [number, number],
        radius,
        height,
        below: product.belowThreshold,
      }
    })
  }, [axis, marginMax, marginMin, products])

  if (view.rows.length === 0 || products.length === 0) return <NoDataState />

  const selected =
    products.find((product) => product.name === selectedName) ?? products[0]
  const hovered = hoveredName
    ? (products.find((product) => product.name === hoveredName) ?? null)
    : null
  const diagonal = (BOARD_WIDTH + BOARD_DEPTH) / Math.SQRT2

  return (
    <Panel
      title="Isometric cost vs margin field"
      action={<StageBadge>3D</StageBadge>}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {ACTION_ORDER.map((action) => (
            <span
              key={action}
              className="inline-flex items-center gap-1.5 text-[11.5px] leading-4 text-muted-foreground"
            >
              <span
                className="size-2 rounded-full"
                style={{
                  backgroundColor:
                    action === 'Maintain'
                      ? 'var(--chart-1)'
                      : action === 'Repricing'
                        ? 'var(--chart-5)'
                        : action === 'Cost Renegotiation'
                          ? 'var(--chart-4)'
                          : 'var(--chart-3)',
                }}
                aria-hidden="true"
              />
              {action}
            </span>
          ))}
        </div>

        <IsometricStage
          ariaLabel={`3D cost versus margin field for ${products.length} products plotted by ${axis === 'ratio' ? 'cost-to-revenue ratio' : 'total cost'} and gross margin, with revenue as column height. ${points.filter((point) => point.below).length} products sit below the ${threshold}% margin threshold.`}
          heightClass="h-[clamp(440px,56vh,580px)]"
          frame={[diagonal + 2, diagonal * 0.59 + 5.2]}
          target={[0, 1.3, 0]}
          footer={
            <>
              <span>X: {axis === 'ratio' ? 'cost ratio' : 'total cost'}</span>
              <span aria-hidden="true">·</span>
              <span>Z: gross margin</span>
              <span aria-hidden="true">·</span>
              <span>Height tracks revenue · size tracks √revenue</span>
              <span aria-hidden="true">·</span>
              <span>Colour = action</span>
            </>
          }
          overlay={
            hovered ? (
              <div className="glass-card absolute bottom-16 left-3 z-20 w-[244px] rounded-xl p-3.5">
                <div className="font-display text-[13.5px] leading-5 font-semibold text-foreground">
                  {hovered.name}
                </div>
                <div className="text-[11px] leading-4 text-muted-foreground">
                  {hovered.division}
                  <span aria-hidden="true"> · </span>
                  {hovered.factory}
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
                  {(
                    [
                      ['Revenue', productMetricValue(hovered, 'sales')],
                      ['Total cost', productMetricValue(hovered, 'cost')],
                      ['Cost / revenue', formatPercent(hovered.costSalesRatio * 100)],
                      ['Gross margin', productMetricValue(hovered, 'margin')],
                      ['Gross profit', productMetricValue(hovered, 'profit')],
                      ['Action', hovered.action],
                    ] as const
                  ).map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dt className="text-[10.5px] leading-4 text-muted-foreground">{label}</dt>
                      <dd
                        className={cn(
                          'tnum truncate text-[12px] leading-5 font-semibold text-foreground',
                          label === 'Gross margin' && hovered.belowThreshold && 'text-negative',
                        )}
                      >
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
                {hovered.belowThreshold && (
                  <p className="mt-2 rounded-md bg-negative/10 px-2 py-1 text-[11px] leading-4 font-medium text-negative">
                    Below the {threshold}% margin threshold
                  </p>
                )}
              </div>
            ) : null
          }
        >
          <ScatterScene
            points={points}
            threshold={threshold}
            marginMin={marginMin}
            marginMax={marginMax}
            hoveredName={hoveredName}
            selectedName={selected.name}
            onHover={setHoveredName}
            onSelect={(product) => setSelectedName(product.name)}
          />
        </IsometricStage>

        <ProductPicker
          products={products}
          value={selected.name}
          onChange={setSelectedName}
          className="w-full sm:w-auto sm:min-w-[320px]"
        />
        <SceneDetailCard product={selected} threshold={threshold} />
      </div>
    </Panel>
  )
}
