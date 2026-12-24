'use client'

import { useMemo } from 'react'
import { LampPost, TreeCluster, WaterTower, type TreeSpot } from './candy-parts'
import { useSceneTheme } from './scene-theme'

interface EnvironmentRoad {
  from: [number, number]
  to: [number, number]
}

const TREES: TreeSpot[] = [
  { x: -10.2, z: 7.6, scale: 1.05 },
  { x: -9.2, z: 8.6, scale: 0.85 },
  { x: -10.5, z: 5.6, scale: 0.9 },
  { x: -10.7, z: -4.6, scale: 0.9 },
  { x: 9.8, z: -8.3, scale: 1.0 },
  { x: 10.5, z: -7.0, scale: 0.84 },
  { x: 10.1, z: 8.6, scale: 1.0 },
  { x: 8.9, z: 9.2, scale: 0.82 },
  { x: 6.6, z: 9.5, scale: 0.9 },
  { x: 4.9, z: 9.7, scale: 0.78 },
  { x: 9.6, z: 1.8, scale: 0.95 },
  { x: 9.0, z: 0.5, scale: 0.8 },
  { x: -3.2, z: 9.2, scale: 0.9 },
  { x: -1.9, z: 9.6, scale: 0.82 },
  { x: 0.2, z: -9.6, scale: 0.9 },
  { x: -0.9, z: -9.3, scale: 0.8 },
]

/**
 * Street furniture and planting that frame the campus: a landmark water tower,
 * perimeter trees and lamp posts along the roads radiating from the HQ.
 */
export function CampusEnvironment({ roads }: { roads: EnvironmentRoad[] }) {
  const { palette } = useSceneTheme()

  const lamps = useMemo(() => {
    return roads.map((road, index) => {
      const [fx, fz] = road.from
      const [tx, tz] = road.to
      const dx = tx - fx
      const dz = tz - fz
      const len = Math.hypot(dx, dz) || 1
      const side = index % 2 === 0 ? 1 : -1
      const nx = -dz / len
      const nz = dx / len
      const t = 0.48
      const x = fx + dx * t + nx * 0.62 * side
      const z = fz + dz * t + nz * 0.62 * side
      const dirX = -nx * side
      const dirZ = -nz * side
      const rotation = Math.atan2(-dirZ, dirX)
      return { x, z, rotation }
    })
  }, [roads])

  return (
    <group>
      <WaterTower position={[-9.9, 0, 2.2]} accent={palette.accent} />
      <TreeCluster trees={TREES} />
      {lamps.map((lamp, index) => (
        <LampPost
          key={index}
          position={[lamp.x, 0, lamp.z]}
          rotation={lamp.rotation}
          scale={0.92}
        />
      ))}
    </group>
  )
}
