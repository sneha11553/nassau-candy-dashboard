'use client'

import { useMemo, useState } from 'react'
import { RoundedBox } from '../three/rounded-box'
import { useDashboardReady } from '../dashboard-provider'
import { NoDataState } from '../no-data'
import { Panel } from '../ui/panel'
import { ProductArt } from '../ui/product-art'
import { IsometricStage, StageBadge } from '../three/isometric-stage'
import {
  InteractiveGroup,
  SelectionPad,
  StageBoard,
} from '../three/structures'
import {
  divisionSceneColor,
  marginSignalColor,
  useSceneTheme,
} from '../three/scene-theme'
import {
  ProductPicker,
  SceneDetailCard,
  productMetricValue,
} from '../three/scene-controls'
import { formatPercent } from '@/lib/dashboard/format'
import type { ProductRow } from '@/lib/dashboard/types'

const MAX_SHOWN = 12
const SPACING_X = 2.5
const SPACING_Z = 2.8
const BASE_HEIGHT = 0.28

function heightFor(profit: number, maxProfit: number): number {
  if (maxProfit <= 0) return 0.7
  return 0.7 + 3.3 * Math.sqrt(Math.max(0, profit) / maxProfit)
}

function ProductBlock({
  product,
  position,
  height,
  threshold,
  active,
  onHover,
  onSelect,
}: {
  product: ProductRow
  position: [number, number, number]
  height: number
  threshold: number
  active: boolean
  onHover: (hovering: boolean) => void
  onSelect: () => void
}) {
  const { palette } = useSceneTheme()
  const color = divisionSceneColor(palette, product.division)
  const signal = marginSignalColor(palette, product.margin, threshold)
  const topY = BASE_HEIGHT + height

  return (
    <InteractiveGroup
      position={position}
      active={active}
      lift={0.2}
      onHover={onHover}
      onClick={onSelect}
    >
      <SelectionPad width={1.9} depth={1.9} active={active} color={color} />

      <RoundedBox
        args={[1.9, BASE_HEIGHT, 1.9]}
        radius={0.1}
        smoothness={3}
        position={[0, BASE_HEIGHT / 2, 0]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial color={palette.roof} roughness={0.8} metalness={0.08} />
      </RoundedBox>

      <RoundedBox
        args={[1.25, height, 1.25]}
        radius={0.16}
        smoothness={4}
        position={[0, BASE_HEIGHT + height / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.22} />
      </RoundedBox>

      <RoundedBox
        args={[1.34, 0.1, 1.34]}
        radius={0.04}
        smoothness={3}
        position={[0, topY - 0.05, 0]}
        castShadow
      >
        <meshStandardMaterial color={palette.building} roughness={0.55} metalness={0.14} />
      </RoundedBox>

      <mesh position={[0, topY + 0.2, 0]} castShadow>
        <sphereGeometry args={[0.19, 20, 20]} />
        <meshStandardMaterial
          color={signal}
          emissive={signal}
          emissiveIntensity={0.75}
          roughness={0.3}
        />
      </mesh>
    </InteractiveGroup>
  )
}

function ProductScene({
  products,
  threshold,
  hoveredName,
  selectedName,
  onHover,
  onSelect,
}: {
  products: ProductRow[]
  threshold: number
  hoveredName: string | null
  selectedName: string | null
  onHover: (name: string | null) => void
  onSelect: (product: ProductRow) => void
}) {
  const cols = Math.min(6, products.length)
  const rows = Math.ceil(products.length / cols)
  const boardWidth = cols * SPACING_X + 2.4
  const boardDepth = rows * SPACING_Z + 2.4
  const maxProfit = Math.max(...products.map((product) => product.profit), 1)

  return (
    <group>
      <StageBoard width={boardWidth} depth={boardDepth} gridStep={1.25} />
      {products.map((product, index) => {
        const col = index % cols
        const row = Math.floor(index / cols)
        const x = (col - (cols - 1) / 2) * SPACING_X
        const z = (row - (rows - 1) / 2) * SPACING_Z
        const active = hoveredName === product.name || selectedName === product.name
        return (
          <ProductBlock
            key={product.name}
            product={product}
            position={[x, 0, z]}
            height={heightFor(product.profit, maxProfit)}
            threshold={threshold}
            active={active}
            onHover={(hovering) => onHover(hovering ? product.name : null)}
            onSelect={() => onSelect(product)}
          />
        )
      })}
    </group>
  )
}

export function ProductShowcase({
  selectedName: controlledName = null,
  onSelect,
}: {
  selectedName?: string | null
  onSelect?: (name: string) => void
}) {
  const { filters, view } = useDashboardReady()
  const [hoveredName, setHoveredName] = useState<string | null>(null)
  const [internalName, setInternalName] = useState<string | null>(null)
  const selectedName = controlledName ?? internalName
  const setSelectedName = (name: string) => {
    setInternalName(name)
    onSelect?.(name)
  }

  const showcase = useMemo(
    () => [...view.products].sort((a, b) => b.profit - a.profit).slice(0, MAX_SHOWN),
    [view.products],
  )

  if (view.rows.length === 0 || showcase.length === 0) return <NoDataState />

  const threshold = filters.marginThreshold
  const selected =
    view.products.find((product) => product.name === selectedName) ?? showcase[0]
  const pickerProducts = showcase.some((product) => product.name === selected.name)
    ? showcase
    : [...showcase, selected]
  const hovered = hoveredName
    ? (showcase.find((product) => product.name === hoveredName) ?? null)
    : null
  const cols = Math.min(6, showcase.length)
  const rows = Math.ceil(showcase.length / cols)
  const boardWidth = cols * SPACING_X + 2.4
  const boardDepth = rows * SPACING_Z + 2.4
  const diagonal = (boardWidth + boardDepth) / Math.SQRT2

  return (
    <Panel
      title="Isometric product showcase"
      action={<StageBadge>3D</StageBadge>}
    >
      <div className="flex flex-col gap-3">
        <IsometricStage
          ariaLabel={`Isometric product showcase of ${showcase.length} products. Selected: ${selected.name}, revenue ${formatPercent(selected.margin)} gross margin.`}
          heightClass="h-[clamp(440px,54vh,560px)]"
          frame={[diagonal + 1.5, diagonal * 0.59 + 5.4]}
          target={[0, 1.5, 0]}
          overlay={
            hovered ? (
              <div className="glass-card absolute bottom-16 left-3 z-20 w-[272px] rounded-xl p-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-card p-1">
                    <ProductArt product={hovered} sizes="44px" />
                  </span>
                  <div className="min-w-0">
                    <div className="font-display text-[13.5px] leading-5 font-semibold text-foreground">
                      {hovered.name}
                    </div>
                    <div className="text-[11px] leading-4 text-muted-foreground">
                      {hovered.division}
                      <span aria-hidden="true"> · </span>
                      {hovered.factory}
                    </div>
                  </div>
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
                  {(
                    [
                      ['Revenue', productMetricValue(hovered, 'sales')],
                      ['Gross profit', productMetricValue(hovered, 'profit')],
                      ['Total cost', productMetricValue(hovered, 'cost')],
                      ['Gross margin', productMetricValue(hovered, 'margin')],
                      ['Profit / unit', productMetricValue(hovered, 'profitPerUnit')],
                      ['Action', hovered.action],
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
          footer={
            <>
              <span>Height tracks gross profit (√)</span>
              <span aria-hidden="true">·</span>
              <span>Colour = division</span>
              <span aria-hidden="true">·</span>
              <span>Sphere = margin signal</span>
            </>
          }
        >
          <ProductScene
            products={showcase}
            threshold={threshold}
            hoveredName={hoveredName}
            selectedName={selected.name}
            onHover={setHoveredName}
            onSelect={(product) => setSelectedName(product.name)}
          />
        </IsometricStage>

        <ProductPicker
          products={pickerProducts}
          value={selected.name}
          onChange={setSelectedName}
          className="w-full lg:w-auto lg:min-w-[320px]"
        />

        <SceneDetailCard product={selected} threshold={threshold} />
      </div>
    </Panel>
  )
}
