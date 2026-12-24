'use client'

import { ReactNode, useEffect, useMemo, useRef } from 'react'
import { Instance, Instances } from '@react-three/drei'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBox } from './rounded-box'
import { usePrefersReducedMotion, useSceneTheme } from './scene-theme'
import {
  Beacon,
  CartonStack,
  ConveyorBelt,
  DeliveryTruck,
  Forklift,
  MixingTank,
  MushroomVent,
  PalletLoad,
  RollUpDoor,
  RoofFan,
  ShelvingRack,
  ShuttleTruck,
  Silo,
  SmokeStack,
  type Vec3,
} from './candy-parts'

export { Beacon }

/* ------------------------------------------------------------------ board */

export function StageBoard({
  width,
  depth,
  gridStep = 1.4,
}: {
  width: number
  depth: number
  gridStep?: number
}) {
  const { palette } = useSceneTheme()

  const gridGeometry = useMemo(() => {
    const positions: number[] = []
    const halfW = width / 2 - 0.35
    const halfD = depth / 2 - 0.35
    for (let x = -halfW; x <= halfW + 0.001; x += gridStep) {
      positions.push(x, 0.014, -halfD, x, 0.014, halfD)
    }
    for (let z = -halfD; z <= halfD + 0.001; z += gridStep) {
      positions.push(-halfW, 0.014, z, halfW, 0.014, z)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    return geometry
  }, [width, depth, gridStep])

  useEffect(() => () => gridGeometry.dispose(), [gridGeometry])

  return (
    <group>
      <RoundedBox
        args={[width + 0.3, 0.42, depth + 0.3]}
        radius={0.3}
        smoothness={4}
        position={[0, -0.62, 0]}
        receiveShadow
      >
        <meshStandardMaterial color={palette.boardEdge} roughness={0.95} metalness={0.02} />
      </RoundedBox>
      <RoundedBox
        args={[width, 0.76, depth]}
        radius={0.34}
        smoothness={4}
        position={[0, -0.38, 0]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial color={palette.board} roughness={0.92} metalness={0.02} />
      </RoundedBox>
      <lineSegments geometry={gridGeometry}>
        <lineBasicMaterial color={palette.grid} transparent opacity={0.8} />
      </lineSegments>
    </group>
  )
}

/* ------------------------------------------------------------------- road */

export function Road({
  from,
  to,
  width = 0.82,
}: {
  from: [number, number]
  to: [number, number]
  width?: number
}) {
  const { palette } = useSceneTheme()
  const dx = to[0] - from[0]
  const dz = to[1] - from[1]
  const length = Math.hypot(dx, dz)
  const midX = (from[0] + to[0]) / 2
  const midZ = (from[1] + to[1]) / 2
  const angle = Math.atan2(dx, dz)
  const dashCount = Math.max(1, Math.floor(length / 0.9))
  const dashLength = Math.min(0.36, length / (dashCount * 2))

  return (
    <group position={[midX, 0, midZ]} rotation={[0, angle, 0]}>
      <mesh position={[0, 0.036, 0]} receiveShadow>
        <boxGeometry args={[width, 0.05, length]} />
        <meshStandardMaterial color={palette.road} roughness={0.95} metalness={0.02} />
      </mesh>
      <Instances limit={Math.max(4, dashCount + 1)}>
        <boxGeometry args={[width * 0.08, 0.03, dashLength]} />
        <meshStandardMaterial color={palette.roadDash} roughness={0.9} />
        {Array.from({ length: dashCount }, (_, index) => (
          <Instance
            key={index}
            position={[0, 0.066, -length / 2 + (index + 0.5) * (length / dashCount)]}
          />
        ))}
      </Instances>
    </group>
  )
}

/* -------------------------------------------------------------- selection */

export function SelectionPad({
  width,
  depth,
  active,
  color,
}: {
  width: number
  depth: number
  active: boolean
  color?: string
}) {
  const { palette } = useSceneTheme()
  if (!active) return null
  return (
    <RoundedBox
      args={[width + 0.5, 0.05, depth + 0.5]}
      radius={0.24}
      smoothness={3}
      position={[0, 0.04, 0]}
    >
      <meshBasicMaterial color={color ?? palette.accent} transparent opacity={0.34} />
    </RoundedBox>
  )
}

/**
 * Wraps any object group with pointer handlers, a cursor change and a small
 * hover lift. `active` is controlled by the owning scene so the HUD stays in sync.
 */
export function InteractiveGroup({
  position = [0, 0, 0],
  active = false,
  lift = 0.14,
  onClick,
  onHover,
  children,
}: {
  position?: [number, number, number]
  active?: boolean
  lift?: number
  onClick?: () => void
  onHover?: (hovering: boolean) => void
  children: ReactNode
}) {
  const group = useRef<THREE.Group>(null)
  const reduced = usePrefersReducedMotion()
  const baseY = position[1]

  useFrame((_, delta) => {
    const node = group.current
    if (!node) return
    const targetY = baseY + (active ? lift : 0)
    node.position.y = reduced
      ? targetY
      : THREE.MathUtils.lerp(node.position.y, targetY, Math.min(1, delta * 10))
  })

  useEffect(() => () => {
    document.body.style.cursor = ''
  }, [])

  const handleOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    document.body.style.cursor = onClick ? 'pointer' : 'default'
    onHover?.(true)
  }
  const handleOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    document.body.style.cursor = ''
    onHover?.(false)
  }
  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    onClick?.()
  }

  return (
    <group ref={group} position={position}>
      <group
        onPointerOver={onHover ? handleOver : undefined}
        onPointerOut={onHover ? handleOut : undefined}
        onClick={onClick ? handleClick : undefined}
      >
        {children}
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ curve */

/** A glowing tube between two world points — used for 3D trend and Pareto lines. */
export function CurveSegment({
  from,
  to,
  color,
  radius = 0.05,
}: {
  from: THREE.Vector3
  to: THREE.Vector3
  color: string
  radius?: number
}) {
  const { position, quaternion, length } = useMemo(() => {
    const direction = new THREE.Vector3().subVectors(to, from)
    const segmentLength = direction.length()
    const midpoint = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5)
    const rotation = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      segmentLength > 0.0001
        ? direction.clone().normalize()
        : new THREE.Vector3(0, 1, 0),
    )
    return { position: midpoint, quaternion: rotation, length: segmentLength }
  }, [from, to])

  if (length < 0.0001) return null
  return (
    <mesh position={position} quaternion={quaternion}>
      <cylinderGeometry args={[radius, radius, length, 10]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.32}
        roughness={0.4}
        metalness={0.1}
      />
    </mesh>
  )
}

/* ------------------------------------------------------------ small shared */

function RibbonWindow({
  position,
  rotation = 0,
  width,
  height = 0.24,
  columns = 4,
  intensity = 0.6,
}: {
  position: Vec3
  rotation?: number
  width: number
  height?: number
  columns?: number
  intensity?: number
}) {
  const { palette } = useSceneTheme()
  const pane = width / columns
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh>
        <boxGeometry args={[width, height, 0.04]} />
        <meshStandardMaterial
          color={palette.window}
          emissive={palette.window}
          emissiveIntensity={intensity}
          roughness={0.35}
          metalness={0.1}
        />
      </mesh>
      {Array.from({ length: columns - 1 }, (_, index) => (
        <mesh key={index} position={[-width / 2 + (index + 1) * pane, 0, 0.026]}>
          <boxGeometry args={[0.04, height, 0.022]} />
          <meshStandardMaterial color={palette.metalDark} roughness={0.55} metalness={0.2} />
        </mesh>
      ))}
      <mesh position={[0, -height / 2 - 0.026, 0.012]}>
        <boxGeometry args={[width + 0.08, 0.04, 0.06]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.6} metalness={0.2} />
      </mesh>
    </group>
  )
}

function Downpipe({
  position,
  bottom,
  top,
  radius = 0.032,
}: {
  position: [number, number]
  bottom: number
  top: number
  radius?: number
}) {
  const { palette } = useSceneTheme()
  const height = Math.max(0.2, top - bottom)
  return (
    <mesh position={[position[0], bottom + height / 2, position[1]]} castShadow>
      <cylinderGeometry args={[radius * 0.85, radius, height, 10]} />
      <meshStandardMaterial color={palette.metalDark} roughness={0.55} metalness={0.35} />
    </mesh>
  )
}

function SawtoothRoof({
  width,
  depth,
  teeth,
  height,
  color,
}: {
  width: number
  depth: number
  teeth: number
  height: number
  color: string
}) {
  const geometry = useMemo(() => {
    const toothWidth = width / teeth
    const shape = new THREE.Shape()
    shape.moveTo(-width / 2, 0)
    for (let i = 0; i < teeth; i += 1) {
      const x = -width / 2 + i * toothWidth
      shape.lineTo(x + toothWidth * 0.82, height)
      shape.lineTo(x + toothWidth, 0)
    }
    shape.closePath()
    const extruded = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      steps: 1,
    })
    extruded.translate(0, 0, -depth / 2)
    extruded.computeVertexNormals()
    return extruded
  }, [width, depth, teeth, height])

  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.66} metalness={0.12} />
    </mesh>
  )
}

function GableRoof({
  width,
  depth,
  height,
  color,
}: {
  width: number
  depth: number
  height: number
  color: string
}) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-width / 2, 0)
    shape.lineTo(0, height)
    shape.lineTo(width / 2, 0)
    shape.closePath()
    const extruded = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      steps: 1,
    })
    extruded.translate(0, 0, -depth / 2)
    extruded.computeVertexNormals()
    return extruded
  }, [width, depth, height])

  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.62} metalness={0.14} />
    </mesh>
  )
}

/* -------------------------------------------------------------- structure */

export type StructureKind = 'factory' | 'warehouse' | 'tower' | 'depot'
export type StructureVariant = 'production' | 'chocolate' | 'sugar' | 'packaging'

interface BuildingProps {
  width: number
  depth: number
  height: number
  accent: string
  beaconColor: string
  beacon: boolean
}

interface StructureProps {
  kind: StructureKind
  /** Factory styling: main production hall, chocolate plant, sugar refinery or packaging line. */
  variant?: StructureVariant
  position?: [number, number, number]
  rotation?: number
  width?: number
  depth?: number
  height: number
  /** Division accent colour used for trim, tanks, doors and fins. */
  color?: string
  /** Signal light colour (margin status). */
  beaconColor?: string
  beacon?: boolean
}

export function Structure({
  kind,
  variant = 'production',
  position = [0, 0, 0],
  rotation = 0,
  width = 2.6,
  depth = 2.2,
  height,
  color,
  beaconColor,
  beacon = true,
}: StructureProps) {
  const { palette } = useSceneTheme()
  const accent = color ?? palette.accent
  const safeHeight = Math.max(0.6, height)
  const signal = beaconColor ?? palette.positive

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.06, 0]} receiveShadow castShadow>
        <boxGeometry args={[width + 0.22, 0.12, depth + 0.22]} />
        <meshStandardMaterial color={palette.concreteDark} roughness={0.86} metalness={0.06} />
      </mesh>

      {kind === 'factory' && (
        <CandyFactory
          variant={variant}
          width={width}
          depth={depth}
          height={safeHeight}
          accent={accent}
          beaconColor={signal}
          beacon={beacon}
        />
      )}
      {kind === 'warehouse' && (
        <Warehouse
          width={width}
          depth={depth}
          height={safeHeight}
          accent={accent}
          beaconColor={signal}
          beacon={beacon}
        />
      )}
      {kind === 'tower' && (
        <Tower
          width={width}
          depth={width}
          height={safeHeight}
          accent={accent}
          beaconColor={signal}
          beacon={beacon}
        />
      )}
      {kind === 'depot' && (
        <Depot
          width={width}
          depth={depth}
          height={safeHeight}
          accent={accent}
          beaconColor={signal}
          beacon={beacon}
        />
      )}
    </group>
  )
}

/* --------------------------------------------------------------- factories */

function CandyFactory({ variant, ...props }: BuildingProps & { variant: StructureVariant }) {
  if (variant === 'chocolate') return <ChocolateHall {...props} />
  if (variant === 'sugar') return <SugarRefinery {...props} />
  if (variant === 'packaging') return <PackagingHall {...props} />
  return <MainFactory {...props} />
}

function MainFactory({ width: w, depth: d, height: h, accent, beaconColor, beacon }: BuildingProps) {
  const { palette } = useSceneTheme()
  const plinth = Math.min(0.34, Math.max(0.2, h * 0.16))
  const roofH = Math.min(0.58, Math.max(0.34, h * 0.2))
  const sawD = d * 0.58
  const sawZ = d / 2 - sawD / 2
  const sawW = w * 0.94
  const teeth = Math.max(3, Math.round(sawW / 0.82))
  const toothW = sawW / teeth
  const flatD = d - sawD
  const flatZ = -d / 2 + flatD / 2
  const deckY = h + 0.12
  const slopeAngle = Math.atan2(roofH, toothW * 0.82)
  const slopeLen = Math.hypot(toothW * 0.82, roofH)

  const doorW = Math.min(0.62, w * 0.17)
  const doorH = Math.min(0.95, Math.max(0.5, h * 0.48))
  const doorX = w * 0.3
  const winW = w * 0.54
  const winX = -w * 0.16
  const winRows = h > 2.3 ? [h * 0.44, h * 0.72] : [Math.max(0.62, h * 0.56)]
  const winCols = Math.max(3, Math.round(winW / 0.42))
  const frontZ = d / 2 + 0.024
  const sideX = w / 2 + 0.024
  const stackH = 0.82 + h * 0.15 + Math.min(0.22, h * 0.04)
  const stackR = Math.min(0.17, Math.max(0.13, w * 0.036))

  return (
    <group>
      <RoundedBox
        args={[w, h, d]}
        radius={Math.min(0.1, h / 5)}
        smoothness={3}
        position={[0, h / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={palette.building} roughness={0.62} metalness={0.12} />
      </RoundedBox>
      <mesh position={[0, plinth / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[w + 0.06, plinth, d + 0.06]} />
        <meshStandardMaterial color={palette.concreteDark} roughness={0.82} metalness={0.06} />
      </mesh>
      <mesh position={[0, h - 0.065, 0]} castShadow>
        <boxGeometry args={[w + 0.06, 0.13, d + 0.06]} />
        <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
      </mesh>

      <mesh position={[0, h + 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 0.08, 0.12, d + 0.08]} />
        <meshStandardMaterial color={palette.roof} roughness={0.68} metalness={0.12} />
      </mesh>

      <group position={[0, deckY - 0.03, sawZ]} rotation={[0, Math.PI, 0]}>
        <SawtoothRoof
          width={sawW}
          depth={sawD * 0.94}
          teeth={teeth}
          height={roofH}
          color={palette.roof}
        />
        {Array.from({ length: teeth }, (_, index) => {
          const x = -sawW / 2 + index * toothW + 0.41 * toothW
          return (
            <mesh
              key={index}
              position={[
                x - Math.sin(slopeAngle) * 0.024,
                roofH / 2 + Math.cos(slopeAngle) * 0.024,
                0,
              ]}
              rotation={[0, 0, slopeAngle]}
            >
              <boxGeometry args={[slopeLen * 0.7, 0.022, sawD * 0.62]} />
              <meshStandardMaterial
                color={palette.window}
                emissive={palette.window}
                emissiveIntensity={0.48}
                roughness={0.35}
              />
            </mesh>
          )
        })}
      </group>

      <RoundedBox
        args={[w * 0.22, 0.2, flatD * 0.52]}
        radius={0.05}
        smoothness={2}
        position={[-w * 0.16, deckY + 0.1, flatZ]}
        castShadow
      >
        <meshStandardMaterial color={palette.metal} roughness={0.45} metalness={0.4} />
      </RoundedBox>
      <RoofFan
        position={[-w * 0.16, deckY + 0.2, flatZ]}
        size={Math.min(0.24, w * 0.07)}
        accent={palette.metalDark}
      />
      <RoundedBox
        args={[w * 0.14, 0.16, flatD * 0.4]}
        radius={0.045}
        smoothness={2}
        position={[w * 0.13, deckY + 0.08, flatZ + 0.02]}
        castShadow
      >
        <meshStandardMaterial color={palette.metal} roughness={0.45} metalness={0.4} />
      </RoundedBox>
      <RoofFan
        position={[w * 0.13, deckY + 0.16, flatZ + 0.02]}
        size={Math.min(0.18, w * 0.055)}
        accent={palette.metalDark}
      />
      <mesh position={[-w * 0.015, deckY + 0.08, flatZ]} castShadow>
        <boxGeometry args={[w * 0.07, 0.09, 0.13]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
      </mesh>
      <MushroomVent
        position={[w * 0.31, deckY, flatZ + flatD * 0.12]}
        radius={0.06}
        height={0.2}
      />
      <MushroomVent
        position={[-w * 0.36, deckY, flatZ + flatD * 0.16]}
        radius={0.055}
        height={0.18}
        accent={accent}
      />

      <SmokeStack
        position={[-w * 0.42, deckY - 0.02, -d * 0.33]}
        height={stackH}
        radius={stackR}
        accent={accent}
      />
      <SmokeStack
        position={[w * 0.4, deckY - 0.02, -d * 0.33]}
        height={stackH * 1.08}
        radius={stackR}
        accent={accent}
        beacon={beacon}
        beaconColor={beaconColor}
      />

      {winRows.map((rowY, index) => (
        <RibbonWindow
          key={index}
          position={[winX, rowY, frontZ]}
          width={winW}
          columns={winCols}
        />
      ))}
      {winRows.map((rowY, index) => (
        <RibbonWindow
          key={`side-${index}`}
          position={[sideX, rowY, -d * 0.02]}
          rotation={Math.PI / 2}
          width={d * 0.5}
          columns={4}
        />
      ))}

      <RollUpDoor
        position={[doorX, 0.1, d / 2 + 0.04]}
        width={doorW}
        height={doorH}
        accent={accent}
        open
      />

      <Downpipe position={[-w * 0.45, d / 2 + 0.055]} bottom={plinth} top={h - 0.16} />
      <Downpipe position={[w * 0.15, d / 2 + 0.055]} bottom={plinth} top={h - 0.16} />

      <ConveyorBelt
        position={[doorX, 0, d / 2 + 0.33]}
        rotation={-Math.PI / 2}
        length={0.62}
        width={0.36}
        speed={0.42}
        accent={accent}
        items={[palette.carton, palette.candyPink, palette.candyLemon, palette.candyMint]}
        itemSize={[0.14, 0.11, 0.14]}
      />

      <PalletLoad
        position={[-w * 0.42, 0, d / 2 + 0.3]}
        colors={[palette.carton, palette.candyCoral, palette.carton]}
        seed={3}
      />
    </group>
  )
}

function ChocolateHall({ width: w, depth: d, height: h, accent, beaconColor, beacon }: BuildingProps) {
  const { palette } = useSceneTheme()
  const plinth = Math.min(0.34, Math.max(0.2, h * 0.16))
  const hallW = w * 0.72
  const hallX = -w / 2 + hallW / 2
  const hallRight = -w / 2 + hallW
  const roofH = Math.min(0.72, Math.max(0.42, h * 0.24))
  const tankX = w * 0.36
  const tankR = 0.25
  const tankH = 0.58 + Math.min(0.46, h * 0.12)
  const tankZ = [-d * 0.29, 0, d * 0.29]
  const tankHeights = [tankH * 0.8, tankH * 1.04, tankH * 0.74]
  const tankBodies = [palette.metal, palette.chocolate, palette.metal]

  const doorW = 0.5
  const doorH = Math.min(0.9, Math.max(0.52, h * 0.46))
  const doorX = hallX - hallW * 0.3
  const winW = hallW * 0.5
  const winX = hallX + hallW * 0.16
  const winRows = h > 2.3 ? [h * 0.46, h * 0.74] : [Math.max(0.66, h * 0.58)]
  const frontZ = d / 2 + 0.024
  const stackH = roofH + 0.72

  return (
    <group>
      <RoundedBox
        args={[hallW, h, d]}
        radius={Math.min(0.1, h / 5)}
        smoothness={3}
        position={[hallX, h / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={palette.building} roughness={0.62} metalness={0.12} />
      </RoundedBox>
      <mesh position={[hallX, plinth / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[hallW + 0.06, plinth, d + 0.06]} />
        <meshStandardMaterial color={palette.concreteDark} roughness={0.82} metalness={0.06} />
      </mesh>
      <mesh position={[hallX, h - 0.065, 0]} castShadow>
        <boxGeometry args={[hallW + 0.06, 0.13, d + 0.06]} />
        <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
      </mesh>

      <group position={[hallX, h, 0]}>
        <GableRoof width={hallW * 1.03} depth={d * 1.01} height={roofH} color={palette.roof} />
      </group>
      <mesh position={[hallX, h + roofH + 0.015, 0]} castShadow>
        <boxGeometry args={[0.09, 0.06, d * 1.03]} />
        <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh
        position={[hallX, h + roofH * 0.42, d * 0.505 + 0.02]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <cylinderGeometry args={[0.13, 0.13, 0.05, 18]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.35} />
      </mesh>
      <mesh
        position={[hallX, h + roofH * 0.42, d * 0.505 + 0.05]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <cylinderGeometry args={[0.06, 0.06, 0.03, 14]} />
        <meshStandardMaterial
          color={palette.window}
          emissive={palette.window}
          emissiveIntensity={0.5}
          roughness={0.35}
        />
      </mesh>

      <SmokeStack
        position={[hallX - hallW * 0.1, h, -d * 0.24]}
        height={stackH}
        radius={0.11}
        accent={accent}
        beacon={beacon}
        beaconColor={beaconColor}
      />

      <mesh position={[tankX, 0.04, 0]} receiveShadow>
        <boxGeometry args={[w * 0.27, 0.08, d * 0.84]} />
        <meshStandardMaterial color={palette.concreteDark} roughness={0.84} metalness={0.06} />
      </mesh>
      {tankZ.map((z, index) => {
        const pipeLen = Math.max(0.12, tankX - tankR - hallRight)
        const pipeY = 0.08 + tankHeights[index] * 0.66
        return (
          <group key={index}>
            <MixingTank
              position={[tankX, 0.08, z]}
              radius={tankR}
              height={tankHeights[index]}
              body={tankBodies[index]}
              accent={accent}
            />
            <mesh
              position={[hallRight + pipeLen / 2, pipeY, z]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.038, 0.038, pipeLen, 10]} />
              <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
            </mesh>
          </group>
        )
      })}

      {winRows.map((rowY, index) => (
        <RibbonWindow
          key={index}
          position={[winX, rowY, frontZ]}
          width={winW}
          columns={4}
        />
      ))}
      {h > 2.2 && (
        <RibbonWindow
          position={[hallRight + 0.024, h * 0.72, 0]}
          rotation={Math.PI / 2}
          width={d * 0.46}
          columns={4}
        />
      )}

      <RollUpDoor
        position={[doorX, 0.1, d / 2 + 0.04]}
        width={doorW}
        height={doorH}
        accent={accent}
      />

      <Downpipe position={[hallX - hallW * 0.47, d / 2 + 0.055]} bottom={plinth} top={h - 0.16} />
      <Downpipe position={[hallX + hallW * 0.47, d / 2 + 0.055]} bottom={plinth} top={h - 0.16} />

      <ConveyorBelt
        position={[hallX + hallW * 0.02, 0, d / 2 + 0.23]}
        length={hallW * 0.66}
        width={0.32}
        speed={0.4}
        accent={accent}
        items={[
          palette.chocolate,
          palette.chocolate,
          palette.candyCoral,
          palette.chocolate,
          palette.candyLemon,
        ]}
        itemSize={[0.17, 0.075, 0.21]}
      />
    </group>
  )
}

function SugarRefinery({ width: w, depth: d, height: h, accent, beaconColor, beacon }: BuildingProps) {
  const { palette } = useSceneTheme()
  const plinth = Math.min(0.34, Math.max(0.2, h * 0.16))
  const hallW = w * 0.64
  const hallX = -w / 2 + hallW / 2
  const hallRight = -w / 2 + hallW
  const siloX = w * 0.33
  const siloR = 0.29
  const siloCyl = Math.max(0.95, 0.75 + h * 0.85)
  const siloZ = [-d * 0.24, d * 0.2]
  const galleryY = Math.min(h * 0.74, 0.64 + siloCyl * 0.66)
  const galleryLen = Math.max(0.16, siloX - siloR - hallRight + 0.06)
  const galleryX = hallRight + galleryLen / 2 - 0.03

  const doorW = 0.48
  const doorH = Math.min(0.88, Math.max(0.5, h * 0.45))
  const doorX = hallX - hallW * 0.27
  const winW = hallW * 0.56
  const winX = hallX + hallW * 0.14
  const winRows = h > 2.3 ? [h * 0.46, h * 0.74] : [Math.max(0.64, h * 0.56)]
  const frontZ = d / 2 + 0.024
  const monitorTop = h + 0.12 + 0.3

  return (
    <group>
      <RoundedBox
        args={[hallW, h, d]}
        radius={Math.min(0.1, h / 5)}
        smoothness={3}
        position={[hallX, h / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={palette.building} roughness={0.62} metalness={0.12} />
      </RoundedBox>
      <mesh position={[hallX, plinth / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[hallW + 0.06, plinth, d + 0.06]} />
        <meshStandardMaterial color={palette.concreteDark} roughness={0.82} metalness={0.06} />
      </mesh>
      <mesh position={[hallX, h - 0.065, 0]} castShadow>
        <boxGeometry args={[hallW + 0.06, 0.13, d + 0.06]} />
        <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
      </mesh>

      <mesh position={[hallX, h + 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[hallW + 0.06, 0.12, d + 0.06]} />
        <meshStandardMaterial color={palette.roof} roughness={0.68} metalness={0.12} />
      </mesh>
      <mesh position={[hallX, h + 0.27, -d * 0.04]} castShadow receiveShadow>
        <boxGeometry args={[hallW * 0.62, 0.3, d * 0.48]} />
        <meshStandardMaterial color={palette.roof} roughness={0.66} metalness={0.12} />
      </mesh>
      <mesh position={[hallX, h + 0.28, -d * 0.04 + d * 0.24 + 0.022]}>
        <boxGeometry args={[hallW * 0.56, 0.11, 0.04]} />
        <meshStandardMaterial
          color={palette.window}
          emissive={palette.window}
          emissiveIntensity={0.52}
          roughness={0.35}
        />
      </mesh>
      <mesh position={[hallX, monitorTop - 0.02, -d * 0.04 + d * 0.24 + 0.022]} castShadow>
        <boxGeometry args={[hallW * 0.64, 0.05, 0.045]} />
        <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
      </mesh>
      <RoofFan
        position={[hallX + hallW * 0.26, h + 0.12, d * 0.34]}
        size={0.24}
        accent={palette.metalDark}
      />
      <MushroomVent
        position={[hallX - hallW * 0.32, h + 0.12, d * 0.36]}
        radius={0.055}
        height={0.18}
      />
      <SmokeStack
        position={[hallX - hallW * 0.3, h + 0.1, -d * 0.34]}
        height={0.82}
        radius={0.09}
        accent={accent}
      />

      <mesh position={[siloX, 0.035, -d * 0.02]} receiveShadow>
        <boxGeometry args={[w * 0.3, 0.07, d * 0.78]} />
        <meshStandardMaterial color={palette.concreteDark} roughness={0.84} metalness={0.06} />
      </mesh>
      {siloZ.map((z, index) => (
        <group key={index}>
          <Silo
            position={[siloX, 0.07, z]}
            radius={siloR}
            height={siloCyl + (index === 1 ? 0.18 : 0)}
            accent={accent}
            beacon={beacon && index === 1}
            beaconColor={beaconColor}
          />
          <mesh position={[galleryX, galleryY, z]} castShadow>
            <boxGeometry args={[galleryLen, 0.11, 0.18]} />
            <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.38} />
          </mesh>
        </group>
      ))}

      {winRows.map((rowY, index) => (
        <RibbonWindow
          key={index}
          position={[winX, rowY, frontZ]}
          width={winW}
          columns={3}
        />
      ))}

      <RollUpDoor
        position={[doorX, 0.1, d / 2 + 0.04]}
        width={doorW}
        height={doorH}
        accent={accent}
      />

      <Downpipe position={[hallX - hallW * 0.46, d / 2 + 0.055]} bottom={plinth} top={h - 0.16} />
      <Downpipe position={[hallX + hallW * 0.46, d / 2 + 0.055]} bottom={plinth} top={h - 0.16} />

      <ConveyorBelt
        position={[hallX + hallW * 0.22, 0, d / 2 + 0.22]}
        length={hallW * 0.56}
        width={0.3}
        speed={0.42}
        accent={accent}
        items={[
          palette.candyMint,
          palette.candyLemon,
          palette.candyPink,
          palette.candyMint,
          palette.candyLemon,
        ]}
        itemSize={[0.12, 0.095, 0.12]}
      />
    </group>
  )
}

function PackagingHall({ width: w, depth: d, height: h, accent, beaconColor, beacon }: BuildingProps) {
  const { palette } = useSceneTheme()
  const plinth = Math.min(0.34, Math.max(0.2, h * 0.16))
  const candyColors = [
    palette.candyPink,
    palette.candyMint,
    palette.candyLemon,
    palette.candyCoral,
    palette.carton,
  ]
  const bayW = w * 0.46
  const bayH = Math.min(1.0, Math.max(0.55, h * 0.5))
  const bayX = -w * 0.06
  const headerTop = 0.1 + bayH + 0.1
  const canopyY = Math.min(headerTop + 0.15, h - 0.2)
  const canopyDepth = 0.62
  const canopyFront = d / 2 + canopyDepth - 0.03
  const valanceW = bayW + 0.36
  const valanceSegments = 8
  const sideRows = h > 2.5 ? [h * 0.4, h * 0.7] : h > 1.45 ? [h * 0.6] : []
  const upperRow = canopyY + 0.34
  const showUpper = upperRow + 0.14 < h - 0.14
  const doorW = 0.46
  const doorH = Math.min(0.85, Math.max(0.5, h * 0.48))
  const sideWinY = h * 0.7
  const showSideWin = h > 2.0

  return (
    <group>
      <RoundedBox
        args={[w, h, d]}
        radius={Math.min(0.1, h / 5)}
        smoothness={3}
        position={[0, h / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={palette.building} roughness={0.6} metalness={0.14} />
      </RoundedBox>
      <mesh position={[0, plinth / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[w + 0.06, plinth, d + 0.06]} />
        <meshStandardMaterial color={palette.concreteDark} roughness={0.82} metalness={0.06} />
      </mesh>
      <mesh position={[0, h - 0.065, 0]} castShadow>
        <boxGeometry args={[w + 0.06, 0.13, d + 0.06]} />
        <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[0, h + 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 0.06, 0.12, d + 0.06]} />
        <meshStandardMaterial color={palette.roof} roughness={0.68} metalness={0.12} />
      </mesh>

      <CartonStack
        position={[-w * 0.24, h + 0.12, -d * 0.04]}
        rotation={0.1}
        cols={3}
        rows={2}
        layers={2}
        carton={[0.17, 0.13, 0.17]}
        colors={candyColors}
        seed={3}
      />
      <CartonStack
        position={[w * 0.12, h + 0.12, d * 0.16]}
        rotation={-0.08}
        cols={2}
        rows={2}
        layers={2}
        carton={[0.16, 0.12, 0.16]}
        colors={candyColors}
        seed={7}
      />
      <MushroomVent position={[w * 0.34, h + 0.12, -d * 0.3]} radius={0.06} height={0.2} />
      <MushroomVent
        position={[-w * 0.36, h + 0.12, -d * 0.34]}
        radius={0.055}
        height={0.18}
        accent={accent}
      />
      <mesh position={[w * 0.4, h + 0.29, d * 0.38]}>
        <cylinderGeometry args={[0.022, 0.026, 0.34, 8]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
      </mesh>
      {beacon && (
        <Beacon position={[w * 0.4, h + 0.52, d * 0.38]} color={beaconColor} size={0.1} />
      )}

      {/* dispatch bay */}
      <mesh position={[bayX, 0.1 + bayH / 2, d / 2 + 0.01]}>
        <boxGeometry args={[bayW, bayH, 0.04]} />
        <meshStandardMaterial color={palette.rubber} roughness={0.92} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[bayX + side * (bayW / 2 + 0.035), 0.1 + (bayH + 0.08) / 2, d / 2 + 0.03]}
          castShadow
        >
          <boxGeometry args={[0.07, bayH + 0.08, 0.1]} />
          <meshStandardMaterial color={palette.metalDark} roughness={0.55} metalness={0.35} />
        </mesh>
      ))}
      <mesh position={[bayX, headerTop + 0.005, d / 2 + 0.03]} castShadow>
        <boxGeometry args={[bayW + 0.2, 0.1, 0.12]} />
        <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
      </mesh>

      <RoundedBox
        args={[valanceW, 0.075, canopyDepth]}
        radius={0.03}
        smoothness={2}
        position={[bayX, canopyY, d / 2 + canopyDepth / 2 - 0.03]}
        castShadow
      >
        <meshStandardMaterial color={palette.roof} roughness={0.6} metalness={0.18} />
      </RoundedBox>
      {Array.from({ length: valanceSegments }, (_, index) => {
        const segW = valanceW / valanceSegments
        const x = bayX - valanceW / 2 + segW * (index + 0.5)
        const stripeColors = [
          palette.candyPink,
          palette.candyLemon,
          palette.candyMint,
          palette.candyCoral,
        ]
        return (
          <mesh key={index} position={[x, canopyY - 0.035, canopyFront + 0.014]}>
            <boxGeometry args={[segW - 0.008, 0.1, 0.032]} />
            <meshStandardMaterial
              color={stripeColors[index % stripeColors.length]}
              roughness={0.55}
              metalness={0.05}
            />
          </mesh>
        )
      })}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[bayX + side * (bayW / 2 + 0.11), (canopyY - 0.04) / 2, canopyFront - 0.08]}
          castShadow
        >
          <boxGeometry args={[0.06, canopyY - 0.04, 0.06]} />
          <meshStandardMaterial color={palette.metalDark} roughness={0.55} metalness={0.35} />
        </mesh>
      ))}

      <ConveyorBelt
        position={[bayX, 0, d / 2 + 0.4]}
        rotation={-Math.PI / 2}
        length={0.56}
        width={0.34}
        speed={0.44}
        accent={accent}
        items={[palette.candyPink, palette.candyMint, palette.candyLemon, palette.candyCoral]}
        itemSize={[0.13, 0.11, 0.13]}
      />

      <CartonStack
        position={[bayX + bayW * 0.3, 0.12, d / 2 + 0.06]}
        rotation={0.08}
        cols={2}
        rows={1}
        layers={2}
        carton={[0.15, 0.13, 0.15]}
        colors={candyColors}
        seed={5}
      />
      <CartonStack
        position={[w * 0.4, 0, d / 2 + 0.32]}
        rotation={0.15}
        cols={2}
        rows={1}
        layers={2}
        carton={[0.17, 0.15, 0.17]}
        colors={candyColors}
        seed={9}
      />

      {showUpper && (
        <RibbonWindow
          position={[bayX, upperRow, d / 2 + 0.024]}
          width={bayW * 0.9}
          columns={4}
        />
      )}
      {sideRows.map((rowY, index) => (
        <RibbonWindow
          key={`left-${index}`}
          position={[bayX - (bayW / 2 + 0.33), rowY, d / 2 + 0.024]}
          width={0.42}
          columns={2}
        />
      ))}
      {sideRows.map((rowY, index) => (
        <RibbonWindow
          key={`right-${index}`}
          position={[bayX + (bayW / 2 + 0.33), rowY, d / 2 + 0.024]}
          width={0.42}
          columns={2}
        />
      ))}

      <RollUpDoor
        position={[w / 2 + 0.045, 0.1, d * 0.05]}
        rotation={Math.PI / 2}
        width={0.5}
        height={doorH}
        accent={accent}
      />
      {showSideWin && (
        <RibbonWindow
          position={[w / 2 + 0.024, sideWinY, d * 0.05]}
          rotation={Math.PI / 2}
          width={d * 0.38}
          columns={2}
        />
      )}

      <Downpipe position={[-w * 0.47, d / 2 + 0.055]} bottom={plinth} top={h - 0.16} />
      <Downpipe position={[w * 0.47, d / 2 + 0.055]} bottom={plinth} top={h - 0.16} />
    </group>
  )
}

/* --------------------------------------------------------------- warehouse */

function Warehouse({ width: w, depth: d, height: h, accent, beaconColor, beacon }: BuildingProps) {
  const { palette } = useSceneTheme()
  const hallBack = -d / 2
  const hallFront = d * 0.02
  const bayDepth = hallFront - hallBack
  const roofLen = bayDepth * 0.5
  const backFront = hallBack + roofLen
  const colH = h - 0.12
  const apronTop = 0.16
  const doorH = Math.min(0.9, Math.max(0.5, h * 0.5))
  const cutTop = Math.min(h - 0.08, apronTop + doorH + 0.16)
  const bayWallH = cutTop - 0.12
  const apronFront = d / 2 + 0.45
  const apronLen = apronFront - hallFront
  const apronZ = (apronFront + hallFront) / 2
  const bayW = 0.64
  const bayCenters = [-w * 0.2, w * 0.2]
  const rackLen = w * 0.74
  const rackTop = h - 0.22
  const rackZ = [backFront + 0.2, backFront + 0.44]
  const roofCenterZ = hallBack + roofLen / 2 + 0.02
  const roofDepth = roofLen + 0.14
  const roofTop = h + 0.13

  return (
    <group>
      {/* enclosed storage block at the rear */}
      <mesh position={[0, 0.12 + colH / 2, hallBack + 0.05]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.08, colH, 0.08]} />
        <meshStandardMaterial color={palette.buildingShade} roughness={0.7} metalness={0.08} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={`back-side-${side}`}
          position={[side * (w / 2 - 0.05), 0.12 + colH / 2, hallBack + roofLen / 2]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.08, colH, roofLen]} />
          <meshStandardMaterial color={palette.building} roughness={0.64} metalness={0.12} />
        </mesh>
      ))}
      <mesh position={[0, 0.12 + colH / 2, backFront]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.08, colH, 0.08]} />
        <meshStandardMaterial color={palette.buildingShade} roughness={0.7} metalness={0.08} />
      </mesh>
      <RoundedBox
        args={[w + 0.18, 0.13, roofDepth]}
        radius={0.04}
        smoothness={2}
        position={[0, h + 0.065, roofCenterZ]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={palette.roof} roughness={0.66} metalness={0.12} />
      </RoundedBox>
      <mesh position={[0, h + 0.06, roofCenterZ + roofDepth / 2 + 0.005]} castShadow>
        <boxGeometry args={[w + 0.2, 0.09, 0.05]} />
        <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[-w * 0.02, roofTop + 0.008, roofCenterZ]}>
        <boxGeometry args={[w * 0.16, 0.016, 0.1]} />
        <meshStandardMaterial
          color={palette.window}
          emissive={palette.window}
          emissiveIntensity={0.45}
          roughness={0.35}
        />
      </mesh>
      <RoofFan
        position={[w * 0.28, roofTop, roofCenterZ]}
        size={0.27}
        accent={palette.metalDark}
      />
      <MushroomVent position={[-w * 0.3, roofTop, roofCenterZ + 0.06]} radius={0.055} height={0.18} />
      <MushroomVent
        position={[-w * 0.17, roofTop, roofCenterZ - 0.1]}
        radius={0.05}
        height={0.16}
        accent={accent}
      />
      <mesh position={[w * 0.43, h + 0.28, backFront - 0.05]}>
        <cylinderGeometry args={[0.022, 0.026, 0.34, 8]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
      </mesh>
      {beacon && (
        <Beacon position={[w * 0.43, h + 0.52, backFront - 0.05]} color={beaconColor} size={0.1} />
      )}
      <RibbonWindow
        position={[w / 2 + 0.012, h * 0.68, hallBack + roofLen / 2]}
        rotation={Math.PI / 2}
        width={roofLen * 0.55}
        columns={2}
      />

      {/* open rack bay at the front (sectioned walls expose the shelving) */}
      {[-1, 1].map((side) => (
        <mesh
          key={`bay-side-${side}`}
          position={[side * (w / 2 - 0.05), 0.12 + bayWallH / 2, backFront + roofLen / 2]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.08, bayWallH, roofLen]} />
          <meshStandardMaterial color={palette.building} roughness={0.64} metalness={0.12} />
        </mesh>
      ))}
      <mesh position={[0, 0.12 + bayWallH / 2, hallFront - 0.035]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.08, bayWallH, 0.07]} />
        <meshStandardMaterial color={palette.building} roughness={0.64} metalness={0.12} />
      </mesh>
      <mesh position={[0, cutTop - 0.035, hallFront + 0.012]} castShadow>
        <boxGeometry args={[w - 0.04, 0.075, 0.03]} />
        <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={`bay-band-${side}`} position={[side * (w / 2 + 0.004), cutTop - 0.035, backFront + roofLen / 2]}>
          <boxGeometry args={[0.03, 0.075, roofLen - 0.04]} />
          <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
        </mesh>
      ))}

      {rackZ.map((z, index) => (
        <ShelvingRack
          key={index}
          position={[0, 0.12, z]}
          length={rackLen}
          height={rackTop - 0.12}
          depth={0.2}
          accent={accent}
          colors={[palette.carton, palette.candyLemon, palette.candyPink, palette.candyMint]}
          seed={index === 0 ? 5 : 9}
        />
      ))}

      {bayCenters.map((x) => (
        <RollUpDoor
          key={x}
          position={[x, apronTop, hallFront + 0.015]}
          width={bayW}
          height={doorH}
          accent={accent}
          open
        />
      ))}

      {/* loading apron */}
      <mesh position={[0, apronTop - 0.055, apronZ]} receiveShadow castShadow>
        <boxGeometry args={[w - 0.06, 0.11, apronLen]} />
        <meshStandardMaterial color={palette.concrete} roughness={0.88} metalness={0.04} />
      </mesh>
      <mesh position={[0, apronTop + 0.008, apronFront - 0.05]}>
        <boxGeometry args={[w - 0.1, 0.03, 0.045]} />
        <meshStandardMaterial color={palette.warning} roughness={0.6} metalness={0.1} />
      </mesh>
      {bayCenters.map((x) => (
        <group key={`dock-${x}`}>
          <mesh position={[x, apronTop + 0.014, hallFront + 0.24]}>
            <boxGeometry args={[bayW * 0.86, 0.028, 0.34]} />
            <meshStandardMaterial color={palette.metalDark} roughness={0.55} metalness={0.35} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position={[x + side * (bayW / 2 + 0.03), apronTop + 0.1, hallFront + 0.065]}
              castShadow
            >
              <boxGeometry args={[0.075, 0.16, 0.075]} />
              <meshStandardMaterial color={palette.rubber} roughness={0.85} />
            </mesh>
          ))}
        </group>
      ))}

      <PalletLoad
        position={[w * 0.42, apronTop, hallFront + 0.72]}
        rotation={0.06}
        colors={[palette.carton, palette.candyCoral, palette.carton]}
        seed={4}
      />
      <PalletLoad
        position={[w * 0.42, apronTop, hallFront + 1.12]}
        rotation={-0.08}
        colors={[palette.carton, palette.candyMint, palette.carton]}
        seed={6}
      />
      <CartonStack
        position={[-w * 0.42, apronTop, hallFront + 0.62]}
        rotation={0.08}
        cols={2}
        rows={2}
        layers={2}
        carton={[0.17, 0.14, 0.17]}
        colors={[palette.carton, palette.candyCoral, palette.carton, palette.candyLemon]}
        seed={11}
      />
      <Forklift position={[-w * 0.19, apronTop, hallFront + 1.05]} rotation={Math.PI / 2} />
    </group>
  )
}

/* ------------------------------------------------------------------- depot */

function Depot({ width: w, depth: d, height: h, accent, beaconColor, beacon }: BuildingProps) {
  const { palette } = useSceneTheme()
  const plinth = Math.min(0.32, Math.max(0.18, h * 0.15))
  const hallW = w * 0.94
  const hallD = d * 0.68
  const hallCenterZ = -d / 2 + hallD / 2
  const hallFrontZ = -d / 2 + hallD
  const apronTop = 0.14
  const yardFront = d / 2 + 0.95
  const apronLen = yardFront - hallFrontZ
  const apronZ = (yardFront + hallFrontZ) / 2
  const doorW = 0.62
  const doorH = Math.min(0.95, Math.max(0.55, h * 0.55))
  const doorZ = hallFrontZ + 0.04
  const bayXs = [-w * 0.3, 0, w * 0.3]
  const canopyDepth = 0.62
  const headTop = apronTop + doorH + 0.12
  const canopyY = Math.min(headTop + 0.2, h - 0.16)
  const canopyZ = hallFrontZ + canopyDepth / 2 - 0.03
  const canopyFront = canopyZ + canopyDepth / 2
  const roofTop = h + 0.12

  return (
    <group>
      <RoundedBox
        args={[hallW, h, hallD]}
        radius={Math.min(0.1, h / 5)}
        smoothness={3}
        position={[0, h / 2, hallCenterZ]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={palette.building} roughness={0.6} metalness={0.14} />
      </RoundedBox>
      <mesh position={[0, plinth / 2, hallCenterZ]} receiveShadow castShadow>
        <boxGeometry args={[hallW + 0.06, plinth, hallD + 0.06]} />
        <meshStandardMaterial color={palette.concreteDark} roughness={0.82} metalness={0.06} />
      </mesh>
      <mesh position={[0, h - 0.065, hallCenterZ]} castShadow>
        <boxGeometry args={[hallW + 0.05, 0.13, hallD + 0.05]} />
        <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
      </mesh>

      <mesh position={[0, h + 0.06, hallCenterZ]} castShadow receiveShadow>
        <boxGeometry args={[hallW + 0.12, 0.12, hallD + 0.12]} />
        <meshStandardMaterial color={palette.roof} roughness={0.66} metalness={0.12} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={`skylight-${side}`}
          position={[side * hallW * 0.16, roofTop + 0.008, hallCenterZ - side * hallD * 0.04]}
        >
          <boxGeometry args={[hallW * 0.22, 0.016, 0.12]} />
          <meshStandardMaterial
            color={palette.window}
            emissive={palette.window}
            emissiveIntensity={0.45}
            roughness={0.35}
          />
        </mesh>
      ))}
      <RoofFan
        position={[hallW * 0.3, roofTop, hallCenterZ - hallD * 0.2]}
        size={0.26}
        accent={palette.metalDark}
      />
      <MushroomVent
        position={[hallW * 0.36, roofTop, hallCenterZ + hallD * 0.2]}
        radius={0.055}
        height={0.18}
      />
      <MushroomVent
        position={[-hallW * 0.34, roofTop, hallCenterZ + hallD * 0.16]}
        radius={0.05}
        height={0.16}
        accent={accent}
      />
      <mesh position={[hallW * 0.42, roofTop + 0.16, hallFrontZ - 0.16]}>
        <cylinderGeometry args={[0.022, 0.026, 0.32, 8]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
      </mesh>
      {beacon && (
        <Beacon
          position={[hallW * 0.42, roofTop + 0.38, hallFrontZ - 0.16]}
          color={beaconColor}
          size={0.1}
        />
      )}

      <RibbonWindow
        position={[hallW / 2 + 0.024, h * 0.7, hallCenterZ + hallD * 0.08]}
        rotation={Math.PI / 2}
        width={hallD * 0.48}
        columns={3}
      />

      <RoundedBox
        args={[hallW * 0.94, 0.09, canopyDepth]}
        radius={0.035}
        smoothness={2}
        position={[0, canopyY, canopyZ]}
        castShadow
      >
        <meshStandardMaterial color={palette.roof} roughness={0.6} metalness={0.18} />
      </RoundedBox>
      <mesh position={[0, canopyY - 0.025, canopyFront + 0.02]}>
        <boxGeometry args={[hallW * 0.94, 0.09, 0.05]} />
        <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={`canopy-post-${side}`}
          position={[side * hallW * 0.43, (canopyY - 0.05 + apronTop) / 2, canopyFront - 0.08]}
          castShadow
        >
          <boxGeometry args={[0.07, canopyY - 0.05 - apronTop, 0.07]} />
          <meshStandardMaterial color={palette.metalDark} roughness={0.55} metalness={0.35} />
        </mesh>
      ))}

      {bayXs.map((x, index) => {
        const open = index < 2
        return (
          <group key={x}>
            <RollUpDoor
              position={[x, apronTop, doorZ]}
              width={doorW}
              height={doorH}
              accent={accent}
              open={open}
            />
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                position={[x + side * (doorW / 2 + 0.03), apronTop + 0.1, doorZ + 0.045]}
                castShadow
              >
                <boxGeometry args={[0.065, 0.16, 0.07]} />
                <meshStandardMaterial color={palette.rubber} roughness={0.85} />
              </mesh>
            ))}
            {open && (
              <mesh position={[x, apronTop + 0.014, doorZ + 0.2]}>
                <boxGeometry args={[doorW * 0.86, 0.028, 0.34]} />
                <meshStandardMaterial color={palette.metalDark} roughness={0.55} metalness={0.35} />
              </mesh>
            )}
          </group>
        )
      })}

      {/* yard */}
      <mesh position={[0, apronTop / 2, apronZ]} receiveShadow castShadow>
        <boxGeometry args={[w * 0.98, apronTop, apronLen]} />
        <meshStandardMaterial color={palette.concrete} roughness={0.88} metalness={0.04} />
      </mesh>
      <mesh position={[0, apronTop + 0.008, yardFront - 0.06]}>
        <boxGeometry args={[w * 0.9, 0.026, 0.045]} />
        <meshStandardMaterial color={palette.warning} roughness={0.6} metalness={0.1} />
      </mesh>

      <DeliveryTruck position={[bayXs[0], apronTop, hallFrontZ + 0.81]} rotation={-Math.PI / 2} accent={accent} />
      <DeliveryTruck position={[bayXs[1], apronTop, hallFrontZ + 0.81]} rotation={-Math.PI / 2} accent={accent} />
      <ShuttleTruck
        laneZ={1.66}
        minX={0.2}
        maxX={1.0}
        accent={accent}
        phase={0.4}
      />

      {/* shipping container in the left yard corner */}
      <group position={[-1.55, apronTop, 1.45]}>
        <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.4, 0.36, 0.9]} />
          <meshStandardMaterial color={palette.candyCoral} roughness={0.62} metalness={0.12} />
        </mesh>
        <mesh position={[0, 0.36, 0]}>
          <boxGeometry args={[0.42, 0.028, 0.92]} />
          <meshStandardMaterial color={palette.metalDark} roughness={0.55} metalness={0.35} />
        </mesh>
        {[-0.07, 0.07].map((offset) => (
          <mesh key={offset} position={[offset, 0.18, 0.452]}>
            <boxGeometry args={[0.014, 0.3, 0.012]} />
            <meshStandardMaterial color={palette.metalDark} roughness={0.55} metalness={0.3} />
          </mesh>
        ))}
      </group>

      <PalletLoad
        position={[bayXs[2] - 0.05, apronTop, hallFrontZ + 0.3]}
        colors={[palette.carton, palette.candyLemon, palette.carton]}
        seed={5}
      />
      <CartonStack
        position={[1.5, apronTop, 0.75]}
        rotation={0.06}
        cols={2}
        rows={2}
        layers={2}
        carton={[0.16, 0.13, 0.16]}
        colors={[palette.carton, palette.candyPink, palette.carton, palette.candyLemon]}
        seed={8}
      />
    </group>
  )
}

/* ------------------------------------------------------------------- tower */

function Tower({ width: w, height: h, accent, beaconColor, beacon }: BuildingProps) {
  const { palette } = useSceneTheme()
  const towerZ = -w * 0.08
  const baseY = 0.26
  const tiers = [
    { fraction: 0.5, scale: 0.84 },
    { fraction: 0.3, scale: 0.64 },
    { fraction: 0.2, scale: 0.46 },
  ]
  let cursor = baseY
  const tierData = tiers.map((tier) => {
    const tierH = h * tier.fraction
    const tierW = w * tier.scale
    const data = { ...tier, tierH, tierW, y: cursor }
    cursor += tierH
    return data
  })
  const topY = cursor
  const topTierW = tierData[tierData.length - 1].tierW
  const antennaH = Math.max(0.72, h * 0.28)
  const doorZ = towerZ + tierData[0].tierW / 2 + 0.03
  const barHeights = [0.16, 0.27, 0.21, 0.36]
  const barW = 0.11
  const barGap = 0.045
  const barSpan = barHeights.length * barW + (barHeights.length - 1) * barGap

  return (
    <group>
      <mesh position={[0, 0.07, 0]} receiveShadow castShadow>
        <boxGeometry args={[w * 1.14, 0.14, w * 1.14]} />
        <meshStandardMaterial color={palette.concreteDark} roughness={0.84} metalness={0.06} />
      </mesh>
      <mesh position={[0, 0.2, 0]} receiveShadow castShadow>
        <boxGeometry args={[w * 1.02, 0.12, w * 1.02]} />
        <meshStandardMaterial color={palette.concrete} roughness={0.86} metalness={0.04} />
      </mesh>

      {tierData.map((tier, index) => {
        const rows = tier.tierH > 1.0 ? [0.3, 0.68] : [0.5]
        const frontZ = towerZ + tier.tierW / 2 + 0.016
        return (
          <group key={index}>
            <RoundedBox
              args={[tier.tierW, tier.tierH, tier.tierW]}
              radius={Math.min(0.09, tier.tierH / 4)}
              smoothness={3}
              position={[0, tier.y + tier.tierH / 2, towerZ]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial color={palette.building} roughness={0.42} metalness={0.28} />
            </RoundedBox>
            {rows.map((fraction) => (
              <group key={fraction}>
                <mesh position={[0, tier.y + tier.tierH * fraction, frontZ]}>
                  <boxGeometry args={[tier.tierW * 0.72, 0.085, 0.03]} />
                  <meshStandardMaterial
                    color={palette.window}
                    emissive={palette.window}
                    emissiveIntensity={0.5}
                    roughness={0.35}
                  />
                </mesh>
                <mesh
                  position={[tier.tierW / 2 + 0.016, tier.y + tier.tierH * fraction, towerZ]}
                  rotation={[0, Math.PI / 2, 0]}
                >
                  <boxGeometry args={[tier.tierW * 0.72, 0.085, 0.03]} />
                  <meshStandardMaterial
                    color={palette.window}
                    emissive={palette.window}
                    emissiveIntensity={0.5}
                    roughness={0.35}
                  />
                </mesh>
              </group>
            ))}
            {index === 0 &&
              [-1, 1].map((side) => (
                <mesh
                  key={side}
                  position={[side * tier.tierW * 0.42, tier.y + tier.tierH / 2, frontZ + 0.008]}
                  castShadow
                >
                  <boxGeometry args={[0.06, tier.tierH * 0.86, 0.045]} />
                  <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
                </mesh>
              ))}
          </group>
        )
      })}

      <mesh position={[0, topY + 0.025, towerZ]} castShadow>
        <boxGeometry args={[topTierW * 0.86, 0.05, topTierW * 0.86]} />
        <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
      </mesh>

      {/* glass entrance + canopy */}
      <mesh position={[0, baseY + 0.26, doorZ]}>
        <boxGeometry args={[0.36, 0.48, 0.035]} />
        <meshStandardMaterial
          color={palette.window}
          emissive={palette.window}
          emissiveIntensity={0.62}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0, baseY + 0.56, doorZ + 0.1]} castShadow>
        <boxGeometry args={[0.62, 0.045, 0.22]} />
        <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
      </mesh>

      {/* stepped bar-chart sculpture on the plaza */}
      <group position={[-w * 0.32, baseY, w * 0.46]}>
        <mesh position={[0, 0.028, 0]} castShadow receiveShadow>
          <boxGeometry args={[barSpan + 0.1, 0.055, 0.2]} />
          <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
        </mesh>
        {barHeights.map((barH, index) => {
          const x = -barSpan / 2 + barW / 2 + index * (barW + barGap)
          return (
            <mesh key={index} position={[x, 0.055 + barH / 2, 0]} castShadow>
              <boxGeometry args={[barW, barH, 0.09]} />
              <meshStandardMaterial
                color={palette.window}
                emissive={palette.window}
                emissiveIntensity={0.8}
                roughness={0.3}
                metalness={0.15}
              />
            </mesh>
          )
        })}
      </group>

      {/* antenna + data ring */}
      <mesh position={[0, topY + antennaH / 2, towerZ]} castShadow>
        <cylinderGeometry args={[0.032, 0.055, antennaH, 10]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
      </mesh>
      {[0.34, 0.56].map((fraction) => (
        <mesh key={fraction} position={[0, topY + antennaH * fraction, towerZ]}>
          <boxGeometry args={[0.26, 0.03, 0.03]} />
          <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, topY + antennaH * 0.68, towerZ]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.15, 0.02, 8, 26]} />
        <meshStandardMaterial
          color={palette.window}
          emissive={palette.window}
          emissiveIntensity={0.75}
          roughness={0.35}
        />
      </mesh>
      {beacon && (
        <Beacon
          position={[0, topY + antennaH + 0.1, towerZ]}
          color={beaconColor}
          size={0.11}
        />
      )}
    </group>
  )
}
