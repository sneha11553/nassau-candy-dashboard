'use client'

import { Fragment, useEffect, useMemo, useRef } from 'react'
import { Instance, Instances } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBox } from './rounded-box'
import { usePrefersReducedMotion, useSceneTheme } from './scene-theme'

export type Vec3 = [number, number, number]

/* ----------------------------------------------------------------- beacon */

export function Beacon({
  position,
  color,
  size = 0.11,
}: {
  position: Vec3
  color: string
  size?: number
}) {
  const ref = useRef<THREE.Mesh>(null)
  const reduced = usePrefersReducedMotion()

  useFrame(({ clock }) => {
    if (!ref.current) return
    const scale = reduced
      ? 1
      : 1 + Math.sin(clock.elapsedTime * 2.2 + position[0] + position[2]) * 0.11
    ref.current.scale.setScalar(scale)
  })

  return (
    <mesh ref={ref} position={position}>
      <sphereGeometry args={[size, 16, 16]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.9}
        roughness={0.35}
      />
    </mesh>
  )
}

/* ------------------------------------------------------------ smoke stack */

const PUFF_COUNT = 4

export function SmokeStack({
  position = [0, 0, 0],
  height,
  radius = 0.15,
  accent,
  beaconColor,
  beacon = false,
  smoke = true,
}: {
  position?: Vec3
  height: number
  radius?: number
  accent: string
  beaconColor?: string
  beacon?: boolean
  smoke?: boolean
}) {
  const { palette } = useSceneTheme()
  const reduced = usePrefersReducedMotion()
  const puffs = useRef<(THREE.Mesh | null)[]>([])
  const puffMats = useRef<(THREE.MeshBasicMaterial | null)[]>([])

  useFrame(({ clock }) => {
    for (let i = 0; i < PUFF_COUNT; i += 1) {
      const mesh = puffs.current[i]
      const mat = puffMats.current[i]
      if (!mesh || !mat) continue
      const phase = reduced
        ? (i + 0.5) / PUFF_COUNT
        : (clock.elapsedTime * 0.17 + i / PUFF_COUNT) % 1
      const spread = phase * 0.12
      mesh.position.set(
        Math.sin(i * 2.1 + phase * 5) * spread,
        height + 0.13 + phase * 0.92,
        Math.cos(i * 1.7 + phase * 4) * spread,
      )
      mesh.scale.setScalar(0.08 + phase * 0.27)
      mat.opacity = reduced ? 0.15 : 0.25 * Math.sin(Math.PI * Math.min(1, phase))
    }
  })

  const band = (fraction: number) => radius * (1 - 0.22 * fraction) + 0.012

  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[radius * 0.78, radius, height, 16]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[radius * 1.12, radius * 1.2, 0.1, 16]} />
        <meshStandardMaterial color={palette.concreteDark} roughness={0.8} metalness={0.1} />
      </mesh>
      {[0.52, 0.76].map((fraction) => {
        const r = band(fraction)
        return (
          <mesh key={fraction} position={[0, height * fraction, 0]}>
            <cylinderGeometry args={[r, r, 0.085, 16]} />
            <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
          </mesh>
        )
      })}
      <mesh position={[0, height + 0.02, 0]} castShadow>
        <cylinderGeometry args={[radius * 0.98, radius * 0.86, 0.09, 16]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.45} metalness={0.4} />
      </mesh>
      <mesh position={[0, height + 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius * 0.58, 14]} />
        <meshStandardMaterial color={palette.rubber} roughness={0.9} />
      </mesh>

      {beacon && (
        <Beacon position={[0, height + 0.18, 0]} color={beaconColor ?? accent} size={0.1} />
      )}

      {smoke &&
        Array.from({ length: PUFF_COUNT }, (_, i) => (
          <mesh
            key={i}
            ref={(node) => {
              puffs.current[i] = node
            }}
          >
            <sphereGeometry args={[1, 10, 10]} />
            <meshBasicMaterial
              ref={(node) => {
                puffMats.current[i] = node
              }}
              color={palette.smoke}
              transparent
              opacity={0.24}
              depthWrite={false}
            />
          </mesh>
        ))}
    </group>
  )
}

/* -------------------------------------------------------------- roof parts */

export function RoofFan({
  position = [0, 0, 0],
  size = 0.3,
  speed = 1.7,
  accent,
}: {
  position?: Vec3
  size?: number
  speed?: number
  accent?: string
}) {
  const { palette } = useSceneTheme()
  const reduced = usePrefersReducedMotion()
  const rotor = useRef<THREE.Group>(null)
  const r = size / 2

  useFrame((_, delta) => {
    if (!reduced && rotor.current) rotor.current.rotation.y += delta * speed
  })

  return (
    <group position={position}>
      <mesh position={[0, 0.05, 0]} castShadow>
        <cylinderGeometry args={[r, r * 1.06, 0.1, 18]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.105, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[r * 0.86, 18]} />
        <meshStandardMaterial color={palette.rubber} roughness={0.85} />
      </mesh>
      <group ref={rotor} position={[0, 0.14, 0]}>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation={[0, (i * Math.PI) / 2, 0]}>
            <mesh position={[r * 0.4, 0, 0]} rotation={[0.42, 0, 0]}>
              <boxGeometry args={[r * 0.78, 0.02, r * 0.24]} />
              <meshStandardMaterial
                color={accent ?? palette.metal}
                roughness={0.42}
                metalness={0.35}
              />
            </mesh>
          </group>
        ))}
        <mesh>
          <cylinderGeometry args={[r * 0.2, r * 0.24, 0.09, 12]} />
          <meshStandardMaterial color={palette.metalDark} roughness={0.45} metalness={0.4} />
        </mesh>
      </group>
    </group>
  )
}

export function MushroomVent({
  position = [0, 0, 0],
  radius = 0.07,
  height = 0.24,
  accent,
}: {
  position?: Vec3
  radius?: number
  height?: number
  accent?: string
}) {
  const { palette } = useSceneTheme()
  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[radius * 0.8, radius * 0.9, height, 12]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.35} />
      </mesh>
      <mesh position={[0, height + 0.035, 0]} castShadow>
        <cylinderGeometry args={[radius * 1.5, radius * 1.35, 0.07, 14]} />
        <meshStandardMaterial color={accent ?? palette.metal} roughness={0.5} metalness={0.35} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------- mixing tank */

export function MixingTank({
  position = [0, 0, 0],
  radius = 0.26,
  height = 0.85,
  body,
  accent,
  agitator = true,
}: {
  position?: Vec3
  radius?: number
  height?: number
  body?: string
  accent: string
  agitator?: boolean
}) {
  const { palette } = useSceneTheme()
  const reduced = usePrefersReducedMotion()
  const rotor = useRef<THREE.Group>(null)
  const shell = body ?? palette.metal

  useFrame((_, delta) => {
    if (!reduced && rotor.current) rotor.current.rotation.y += delta * 0.9
  })

  return (
    <group position={position}>
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[radius * 1.08, radius * 1.12, 0.1, 20]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.55} metalness={0.45} />
      </mesh>
      <mesh position={[0, 0.1 + height / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius * 0.94, radius, height, 22]} />
        <meshStandardMaterial color={shell} roughness={0.34} metalness={0.52} />
      </mesh>
      <mesh position={[0, 0.1 + height, 0]} castShadow>
        <sphereGeometry args={[radius * 0.94, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={shell} roughness={0.34} metalness={0.52} />
      </mesh>
      <mesh position={[0, 0.1 + height * 0.58, 0]}>
        <cylinderGeometry args={[radius * 0.975, radius * 0.985, 0.085, 22]} />
        <meshStandardMaterial color={accent} roughness={0.42} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.18, 0]}>
        <cylinderGeometry args={[radius * 1.01, radius * 1.01, 0.05, 22]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.45} />
      </mesh>
      <mesh position={[radius * 0.92, 0.24, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 0.24, 10]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.45} />
      </mesh>
      <mesh position={[-radius * 0.5, 0.1 + height + radius * 0.9, -radius * 0.2]}>
        <cylinderGeometry args={[0.032, 0.032, 0.5, 10]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.45} />
      </mesh>

      {agitator && (
        <group ref={rotor} position={[0, 0.1 + height + radius * 0.96, 0]}>
          {[0, Math.PI / 3, (2 * Math.PI) / 3].map((angle) => (
            <mesh key={angle} rotation={[0, angle, 0]} castShadow>
              <boxGeometry args={[radius * 1.45, 0.035, 0.055]} />
              <meshStandardMaterial color={palette.metalDark} roughness={0.4} metalness={0.5} />
            </mesh>
          ))}
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.05, 0.065, 0.11, 12]} />
            <meshStandardMaterial color={accent} roughness={0.4} metalness={0.3} />
          </mesh>
        </group>
      )}
    </group>
  )
}

/* -------------------------------------------------------------------- silo */

export function Silo({
  position = [0, 0, 0],
  radius = 0.29,
  height = 1.6,
  accent,
  beaconColor,
  beacon = false,
}: {
  position?: Vec3
  radius?: number
  height?: number
  accent: string
  beaconColor?: string
  beacon?: boolean
}) {
  const { palette } = useSceneTheme()
  const legHeight = 0.32
  const hopperHeight = 0.32
  const coneHeight = 0.32
  const cylinderBottom = legHeight + hopperHeight
  const cylinderTop = cylinderBottom + height

  return (
    <group position={position}>
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz], index) => (
        <mesh key={index} position={[sx * radius * 0.66, legHeight / 2, sz * radius * 0.66]} castShadow>
          <boxGeometry args={[0.055, legHeight, 0.055]} />
          <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
        </mesh>
      ))}

      <mesh position={[0, legHeight + hopperHeight / 2, 0]} rotation={[Math.PI, 0, 0]} castShadow>
        <coneGeometry args={[radius, hopperHeight, 20]} />
        <meshStandardMaterial color={palette.metal} roughness={0.38} metalness={0.5} />
      </mesh>
      <mesh position={[0, legHeight / 2, 0]}>
        <cylinderGeometry args={[0.07, 0.085, legHeight, 12]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.45} metalness={0.45} />
      </mesh>

      <mesh position={[0, cylinderBottom + height / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, height, 22]} />
        <meshStandardMaterial color={palette.metal} roughness={0.38} metalness={0.48} />
      </mesh>
      {[0.28, 0.72].map((fraction) => (
        <mesh key={fraction} position={[0, cylinderBottom + height * fraction, 0]}>
          <cylinderGeometry args={[radius + 0.014, radius + 0.014, 0.075, 22]} />
          <meshStandardMaterial
            color={fraction > 0.5 ? accent : palette.metalDark}
            roughness={0.45}
            metalness={0.3}
          />
        </mesh>
      ))}
      <mesh position={[0, cylinderTop + coneHeight / 2, 0]} castShadow>
        <coneGeometry args={[radius * 1.06, coneHeight, 22]} />
        <meshStandardMaterial color={palette.roof} roughness={0.55} metalness={0.25} />
      </mesh>
      <mesh position={[0, cylinderBottom + height * 0.5, radius + 0.02]}>
        <boxGeometry args={[0.06, height * 0.94, 0.03]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.55} metalness={0.3} />
      </mesh>

      {beacon && (
        <>
          <mesh position={[0, cylinderTop + coneHeight + 0.07, 0]}>
            <cylinderGeometry args={[0.022, 0.026, 0.16, 8]} />
            <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
          </mesh>
          <Beacon
            position={[0, cylinderTop + coneHeight + 0.2, 0]}
            color={beaconColor ?? accent}
            size={0.095}
          />
        </>
      )}
    </group>
  )
}

/* --------------------------------------------------------------- dock door */

export function RollUpDoor({
  position,
  rotation = 0,
  width,
  height,
  accent,
  open = false,
}: {
  position: Vec3
  rotation?: number
  width: number
  height: number
  accent: string
  open?: boolean
}) {
  const { palette } = useSceneTheme()
  const visible = open ? height * 0.32 : height
  const slats = Math.max(2, Math.floor(visible / 0.14))
  const jambHeight = height + 0.06

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, height / 2 - 0.01, -0.035]}>
        <boxGeometry args={[width + 0.02, height, 0.03]} />
        <meshStandardMaterial color={palette.rubber} roughness={0.92} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (width / 2 + 0.028), jambHeight / 2, 0.015]} castShadow>
          <boxGeometry args={[0.055, jambHeight, 0.09]} />
          <meshStandardMaterial color={palette.metalDark} roughness={0.55} metalness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, height + 0.045, 0.015]} castShadow>
        <boxGeometry args={[width + 0.16, 0.09, 0.11]} />
        <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[0, height - visible / 2, 0.006]} castShadow>
        <boxGeometry args={[width - 0.01, visible, 0.035]} />
        <meshStandardMaterial color={palette.metal} roughness={0.5} metalness={0.32} />
      </mesh>
      {Array.from({ length: slats }, (_, index) => (
        <mesh
          key={index}
          position={[0, height - 0.075 - index * (visible / slats), 0.026]}
        >
          <boxGeometry args={[width - 0.035, 0.016, 0.012]} />
          <meshStandardMaterial color={palette.metalDark} roughness={0.55} metalness={0.3} />
        </mesh>
      ))}
      <mesh position={[0, height - visible + 0.02, 0.03]}>
        <boxGeometry args={[width - 0.01, 0.045, 0.045]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
      </mesh>
    </group>
  )
}

/* ----------------------------------------------------------- conveyor belt */

export function ConveyorBelt({
  position = [0, 0, 0],
  rotation = 0,
  length,
  width = 0.32,
  speed = 0.5,
  legs = true,
  accent,
  items = [],
  itemSize = [0.13, 0.1, 0.13],
}: {
  position?: Vec3
  rotation?: number
  length: number
  width?: number
  speed?: number
  legs?: boolean
  accent?: string
  items?: string[]
  itemSize?: Vec3
}) {
  const { palette } = useSceneTheme()
  const reduced = usePrefersReducedMotion()
  const deck = 0.16
  const itemRefs = useRef<(THREE.Group | null)[]>([])
  const travel = useRef(0)

  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 16
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.fillStyle = palette.rubber
    ctx.fillRect(0, 0, 64, 16)
    ctx.fillStyle = palette.metal
    ctx.globalAlpha = 0.5
    ctx.fillRect(6, 0, 10, 16)
    ctx.fillRect(38, 0, 10, 16)
    ctx.globalAlpha = 0.22
    ctx.fillRect(22, 0, 3, 16)
    ctx.fillRect(54, 0, 3, 16)
    const tex = new THREE.CanvasTexture(canvas)
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.colorSpace = THREE.SRGBColorSpace
    tex.repeat.set(Math.max(2, Math.round(length / 0.24)), 1)
    tex.anisotropy = 4
    return tex
  }, [length, palette.rubber, palette.metal])

  useEffect(() => () => texture?.dispose(), [texture])

  useFrame((_, delta) => {
    if (texture && !reduced) {
      texture.offset.x = (((texture.offset.x - (delta * speed) / 0.24) % 1) + 1) % 1
    }
    if (items.length === 0) return
    if (!reduced) travel.current += (delta * speed) / length
    const span = length - itemSize[0]
    for (let i = 0; i < items.length; i += 1) {
      const node = itemRefs.current[i]
      if (!node) continue
      const phase = (((i / items.length + travel.current) % 1) + 1) % 1
      node.position.x = -span / 2 + phase * span
      const edge = reduced ? 1 : Math.min(1, Math.min(phase, 1 - phase) * 8)
      node.scale.setScalar(Math.max(0.001, edge))
    }
  })

  const stations =
    length > 1.1 ? [-length / 2 + 0.08, 0, length / 2 - 0.08] : [-length / 2 + 0.07, length / 2 - 0.07]

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, deck - 0.035, 0]} castShadow receiveShadow>
        <boxGeometry args={[length, 0.07, width]} />
        <meshStandardMaterial
          map={texture ?? undefined}
          color={texture ? '#ffffff' : palette.rubber}
          roughness={0.86}
          metalness={0.04}
        />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0, deck - 0.015, side * (width / 2 + 0.018)]} castShadow>
          <boxGeometry args={[length + 0.04, 0.06, 0.038]} />
          <meshStandardMaterial
            color={accent ?? palette.metalDark}
            roughness={0.5}
            metalness={0.3}
          />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * length * 0.5, deck - 0.035, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.052, 0.052, width * 0.94, 14]} />
          <meshStandardMaterial color={palette.metal} roughness={0.4} metalness={0.45} />
        </mesh>
      ))}
      {legs &&
        stations.map((x, index) =>
          [-1, 1].map((side) => (
            <mesh
              key={`${index}-${side}`}
              position={[x, (deck - 0.07) / 2, side * (width / 2 - 0.025)]}
              castShadow
            >
              <boxGeometry args={[0.045, deck - 0.07, 0.045]} />
              <meshStandardMaterial color={palette.metalDark} roughness={0.55} metalness={0.35} />
            </mesh>
          )),
        )}
      {items.map((color, index) => (
        <group
          key={index}
          ref={(node) => {
            itemRefs.current[index] = node
          }}
          position={[0, deck + itemSize[1] / 2 + 0.008, 0]}
          rotation={[0, (index % 2 === 0 ? 1 : -1) * 0.28, 0]}
        >
          <mesh castShadow>
            <boxGeometry args={itemSize} />
            <meshStandardMaterial color={color} roughness={0.6} metalness={0.05} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/* ----------------------------------------------------------------- cartons */

export interface CartonItem {
  position: Vec3
  size: Vec3
  color: string
}

/** One instanced draw call for many cartons (rack fill, yard stacks). */
export function CartonField({
  items,
  castShadow = false,
}: {
  items: CartonItem[]
  castShadow?: boolean
}) {
  if (items.length === 0) return null
  return (
    <Instances limit={Math.max(8, items.length + 2)} castShadow={castShadow}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#ffffff" roughness={0.72} metalness={0.04} />
      {items.map((item, index) => (
        <Instance
          key={index}
          position={item.position}
          scale={item.size}
          color={item.color}
        />
      ))}
    </Instances>
  )
}

export function CartonStack({
  position = [0, 0, 0],
  rotation = 0,
  cols = 2,
  rows = 2,
  layers = 2,
  carton = [0.19, 0.15, 0.19],
  colors,
  seed = 1,
  castShadow = true,
}: {
  position?: Vec3
  rotation?: number
  cols?: number
  rows?: number
  layers?: number
  carton?: Vec3
  colors: string[]
  seed?: number
  castShadow?: boolean
}) {
  const [cw, ch, cd] = carton
  const items = useMemo<CartonItem[]>(() => {
    const list: CartonItem[] = []
    for (let layer = 0; layer < layers; layer += 1) {
      for (let col = 0; col < cols; col += 1) {
        for (let row = 0; row < rows; row += 1) {
          const hash = (seed * 13 + layer * 7 + col * 5 + row * 11) % 97
          const inset = cols > 1 && layer === layers - 1 && layers > 1 ? 1 : 0
          if (inset && (col === 0 || col === cols - 1) && cols > 2) continue
          const jitterX = ((hash % 5) - 2) * 0.008
          const jitterZ = (((hash >> 2) % 5) - 2) * 0.008
          list.push({
            position: [
              (col - (cols - 1) / 2) * (cw * 1.03) + jitterX,
              ch / 2 + layer * ch,
              (row - (rows - 1) / 2) * (cd * 1.03) + jitterZ,
            ],
            size: [cw, ch, cd],
            color: colors[(hash + layer * 3) % colors.length],
          })
        }
      }
    }
    return list
  }, [cols, rows, layers, cw, ch, cd, colors, seed])

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <CartonField items={items} castShadow={castShadow} />
    </group>
  )
}

/* ------------------------------------------------------------------ pallet */

export function PalletLoad({
  position = [0, 0, 0],
  rotation = 0,
  colors,
  withCartons = true,
  seed = 2,
}: {
  position?: Vec3
  rotation?: number
  colors: string[]
  withCartons?: boolean
  seed?: number
}) {
  const { palette } = useSceneTheme()
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {[
        [-0.14, -0.11],
        [0.14, -0.11],
        [-0.14, 0.11],
        [0.14, 0.11],
      ].map(([x, z], index) => (
        <mesh key={index} position={[x, 0.025, z]}>
          <boxGeometry args={[0.075, 0.05, 0.075]} />
          <meshStandardMaterial color={palette.timber} roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, 0.065, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.03, 0.34]} />
        <meshStandardMaterial color={palette.timber} roughness={0.88} />
      </mesh>
      {withCartons && (
        <group position={[0, 0.082, 0]}>
          <CartonStack
            cols={2}
            rows={1}
            layers={2}
            carton={[0.18, 0.13, 0.285]}
            colors={colors}
            seed={seed}
          />
          <mesh position={[0, 0.135, 0]}>
            <boxGeometry args={[0.365, 0.02, 0.295]} />
            <meshStandardMaterial color={palette.concreteDark} roughness={0.8} />
          </mesh>
        </group>
      )}
    </group>
  )
}

/* --------------------------------------------------------------- racking */

export function ShelvingRack({
  position = [0, 0, 0],
  length,
  height,
  depth = 0.22,
  accent,
  colors,
  seed = 4,
}: {
  position?: Vec3
  length: number
  height: number
  depth?: number
  accent: string
  colors: string[]
  seed?: number
}) {
  const { palette } = useSceneTheme()
  const levels = height > 2 ? 3 : 2
  const bottom = 0.26
  const spacing = (height - bottom) / levels
  const shelfYs = Array.from({ length: levels }, (_, index) => bottom + index * spacing)
  const cartonHeight = Math.min(0.2, spacing * 0.56)
  const cartonWidth = 0.17
  const perShelf = Math.max(1, Math.floor((length - 0.14) / (cartonWidth * 1.12)))

  const cartons = useMemo<CartonItem[]>(() => {
    const list: CartonItem[] = []
    shelfYs.forEach((shelfY, levelIndex) => {
      for (let i = 0; i < perShelf; i += 1) {
        const hash = (seed * 17 + levelIndex * 31 + i * 7) % 100
        if (hash % 5 === 0) continue
        const x =
          perShelf === 1
            ? 0
            : -length / 2 + 0.16 + i * ((length - 0.32) / (perShelf - 1))
        list.push({
          position: [
            x,
            shelfY + 0.045 + cartonHeight / 2,
            (hash % 3 === 0 ? 1 : -1) * depth * 0.02,
          ],
          size: [cartonWidth, cartonHeight, depth * 0.68],
          color: hash % 4 === 0 ? colors[hash % colors.length] : colors[0],
        })
      }
    })
    return list
  }, [shelfYs, perShelf, cartonHeight, depth, length, colors, seed])

  const uprights = [-length / 2, 0, length / 2]

  return (
    <group position={position}>
      {uprights.map((x) => (
        <mesh key={x} position={[x, height / 2, 0]} castShadow>
          <boxGeometry args={[0.055, height, depth + 0.04]} />
          <meshStandardMaterial color={palette.metalDark} roughness={0.55} metalness={0.35} />
        </mesh>
      ))}
      {shelfYs.map((shelfY) => (
        <group key={shelfY}>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[0, shelfY + 0.01, side * (depth / 2 + 0.01)]}>
              <boxGeometry args={[length, 0.045, 0.035]} />
              <meshStandardMaterial color={accent} roughness={0.45} metalness={0.3} />
            </mesh>
          ))}
          <mesh position={[0, shelfY + 0.035, 0]} receiveShadow>
            <boxGeometry args={[length - 0.03, 0.022, depth * 0.82]} />
            <meshStandardMaterial color={palette.metal} roughness={0.55} metalness={0.25} />
          </mesh>
        </group>
      ))}
      <CartonField items={cartons} />
    </group>
  )
}

/* ------------------------------------------------------------------ trucks */

export function DeliveryTruck({
  position = [0, 0, 0],
  rotation = 0,
  accent,
  cargo,
}: {
  position?: Vec3
  rotation?: number
  accent: string
  cargo?: string
}) {
  const { palette } = useSceneTheme()
  const trailerColor = cargo ?? palette.metal
  const axleX = [-0.6, -0.3, 0.46]

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <RoundedBox
        args={[1, 0.44, 0.38]}
        radius={0.045}
        smoothness={2}
        position={[-0.22, 0.4, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={trailerColor} roughness={0.5} metalness={0.3} />
      </RoundedBox>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[-0.22, 0.4, side * 0.196]}>
          <boxGeometry args={[0.9, 0.085, 0.014]} />
          <meshStandardMaterial color={accent} roughness={0.45} metalness={0.25} />
        </mesh>
      ))}
      <mesh position={[-0.08, 0.165, 0]} castShadow>
        <boxGeometry args={[1.34, 0.075, 0.3]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.55} metalness={0.35} />
      </mesh>
      <RoundedBox
        args={[0.42, 0.42, 0.36]}
        radius={0.07}
        smoothness={3}
        position={[0.44, 0.38, 0]}
        castShadow
      >
        <meshStandardMaterial color={accent} roughness={0.42} metalness={0.3} />
      </RoundedBox>
      <mesh position={[0.655, 0.48, 0]}>
        <boxGeometry args={[0.02, 0.15, 0.27]} />
        <meshStandardMaterial color={palette.rubber} roughness={0.25} metalness={0.4} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0.5, 0.49, side * 0.184]}>
          <boxGeometry args={[0.17, 0.11, 0.015]} />
          <meshStandardMaterial color={palette.rubber} roughness={0.25} metalness={0.4} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0.652, 0.25, side * 0.115]}>
          <boxGeometry args={[0.024, 0.045, 0.065]} />
          <meshStandardMaterial
            color={palette.candyLemon}
            emissive={palette.candyLemon}
            emissiveIntensity={0.6}
            roughness={0.35}
          />
        </mesh>
      ))}
      {axleX.map((x) =>
        [-1, 1].map((side) => (
          <group key={`${x}-${side}`} position={[x, 0.088, side * 0.178]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.088, 0.088, 0.07, 16]} />
              <meshStandardMaterial color={palette.rubber} roughness={0.85} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, side * 0.022]}>
              <cylinderGeometry args={[0.036, 0.036, 0.072, 12]} />
              <meshStandardMaterial color={palette.metal} roughness={0.45} metalness={0.4} />
            </mesh>
          </group>
        )),
      )}
    </group>
  )
}

/** Yard shuttle: eases back and forth along the apron without turning. */
export function ShuttleTruck({
  laneZ,
  minX,
  maxX,
  accent,
  cargo,
  phase = 0.4,
}: {
  laneZ: number
  minX: number
  maxX: number
  accent: string
  cargo?: string
  phase?: number
}) {
  const group = useRef<THREE.Group>(null)
  const reduced = usePrefersReducedMotion()
  const center = (minX + maxX) / 2
  const amplitude = (maxX - minX) / 2

  useFrame(({ clock }) => {
    const node = group.current
    if (!node) return
    const wave = Math.sin(clock.elapsedTime * 0.24 + phase)
    node.position.x = center + (reduced ? 0.35 : wave) * amplitude
  })

  return (
    <group ref={group} position={[reduced ? center + amplitude * 0.35 : center, 0, laneZ]}>
      <DeliveryTruck accent={accent} cargo={cargo} />
    </group>
  )
}

/* ---------------------------------------------------------------- forklift */

export function Forklift({
  position = [0, 0, 0],
  rotation = 0,
}: {
  position?: Vec3
  rotation?: number
}) {
  const { palette } = useSceneTheme()
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <RoundedBox
        args={[0.26, 0.17, 0.22]}
        radius={0.035}
        smoothness={2}
        position={[0, 0.18, 0]}
        castShadow
      >
        <meshStandardMaterial color={palette.warning} roughness={0.5} metalness={0.2} />
      </RoundedBox>
      <mesh position={[-0.03, 0.32, 0]} castShadow>
        <boxGeometry args={[0.14, 0.11, 0.18]} />
        <meshStandardMaterial color={palette.rubber} roughness={0.7} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0.03, 0.4, side * 0.09]}>
          <boxGeometry args={[0.03, 0.24, 0.03]} />
          <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0.03, 0.53, 0]} castShadow>
        <boxGeometry args={[0.2, 0.03, 0.22]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0.15, 0.32, side * 0.065]} castShadow>
          <boxGeometry args={[0.035, 0.5, 0.035]} />
          <meshStandardMaterial color={palette.metalDark} roughness={0.45} metalness={0.45} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0.29, 0.09, side * 0.06]}>
          <boxGeometry args={[0.27, 0.028, 0.055]} />
          <meshStandardMaterial color={palette.metal} roughness={0.45} metalness={0.4} />
        </mesh>
      ))}
      {[
        [-0.08, -0.1],
        [-0.08, 0.1],
        [0.09, -0.1],
        [0.09, 0.1],
      ].map(([x, z], index) => (
        <mesh key={index} position={[x, 0.06, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.045, 12]} />
          <meshStandardMaterial color={palette.rubber} roughness={0.85} />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ lamps */

export function LampPost({
  position = [0, 0, 0],
  rotation = 0,
  scale = 1,
}: {
  position?: Vec3
  rotation?: number
  scale?: number
}) {
  const { palette } = useSceneTheme()
  return (
    <group position={position} rotation={[0, rotation, 0]} scale={scale}>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.055, 0.07, 0.06, 10]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.44, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.03, 0.82, 10]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0.11, 0.85, 0]} castShadow>
        <boxGeometry args={[0.24, 0.032, 0.032]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0.24, 0.835, 0]}>
        <boxGeometry args={[0.15, 0.04, 0.085]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0.24, 0.812, 0]}>
        <boxGeometry args={[0.11, 0.014, 0.06]} />
        <meshStandardMaterial
          color={palette.window}
          emissive={palette.window}
          emissiveIntensity={0.7}
          roughness={0.35}
        />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------- water tower */

export function WaterTower({
  position = [0, 0, 0],
  accent,
}: {
  position?: Vec3
  accent: string
}) {
  const { palette } = useSceneTheme()
  const legH = 1.1
  const corners: [number, number][] = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]
  return (
    <group position={position}>
      {corners.map(([sx, sz], index) => (
        <mesh key={index} position={[sx * 0.27, legH / 2, sz * 0.27]} castShadow>
          <cylinderGeometry args={[0.034, 0.045, legH, 10]} />
          <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, legH * 0.52, 0]}>
        <boxGeometry args={[0.62, 0.04, 0.04]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, legH * 0.52, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.62, 0.04, 0.04]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, legH + 0.03, 0]} castShadow>
        <cylinderGeometry args={[0.4, 0.4, 0.06, 20]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, legH + 0.06 + 0.28, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.56, 24]} />
        <meshStandardMaterial color={palette.metal} roughness={0.42} metalness={0.4} />
      </mesh>
      <mesh position={[0, legH + 0.06 + 0.28, 0]}>
        <cylinderGeometry args={[0.436, 0.436, 0.12, 24]} />
        <meshStandardMaterial color={accent} roughness={0.42} metalness={0.3} />
      </mesh>
      <mesh position={[0, legH + 0.06 + 0.56 + 0.15, 0]} castShadow>
        <coneGeometry args={[0.47, 0.3, 24]} />
        <meshStandardMaterial color={palette.roof} roughness={0.55} metalness={0.25} />
      </mesh>
      <mesh position={[0, legH + 0.06 + 0.56 + 0.32, 0]}>
        <sphereGeometry args={[0.06, 12, 12]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.45} metalness={0.4} />
      </mesh>
      <mesh position={[0, legH * 0.5, 0.28]}>
        <boxGeometry args={[0.055, legH, 0.03]} />
        <meshStandardMaterial color={palette.metalDark} roughness={0.55} metalness={0.3} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ trees */

export interface TreeSpot {
  x: number
  z: number
  scale: number
}

export function TreeCluster({ trees }: { trees: TreeSpot[] }) {
  const { palette } = useSceneTheme()

  const tones = useMemo(() => {
    const base = new THREE.Color(palette.foliage)
    return [
      '#' + base.clone().getHexString(),
      '#' + base.clone().offsetHSL(0.015, 0, 0.045).getHexString(),
      '#' + base.clone().offsetHSL(-0.02, 0, -0.035).getHexString(),
    ]
  }, [palette.foliage])

  return (
    <>
      <Instances limit={trees.length + 2} castShadow receiveShadow>
        <cylinderGeometry args={[0.05, 0.075, 0.32, 7]} />
        <meshStandardMaterial color={palette.timber} roughness={0.9} />
        {trees.map((tree, index) => (
          <Instance
            key={index}
            position={[tree.x, 0.16 * tree.scale, tree.z]}
            scale={[tree.scale, tree.scale, tree.scale]}
          />
        ))}
      </Instances>
      <Instances limit={trees.length * 2 + 2} castShadow>
        <icosahedronGeometry args={[0.3, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.86} metalness={0} />
        {trees.map((tree, index) => (
          <Fragment key={index}>
            <Instance
              position={[tree.x, 0.46 * tree.scale, tree.z]}
              scale={[tree.scale, tree.scale * 1.08, tree.scale]}
              color={tones[index % tones.length]}
            />
            <Instance
              position={[
                tree.x + 0.08 * tree.scale,
                0.67 * tree.scale,
                tree.z - 0.05 * tree.scale,
              ]}
              scale={[0.68 * tree.scale, 0.64 * tree.scale, 0.68 * tree.scale]}
              color={tones[(index + 1) % tones.length]}
            />
          </Fragment>
        ))}
      </Instances>
    </>
  )
}
