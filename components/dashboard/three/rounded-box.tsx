'use client'

import { forwardRef, useMemo } from 'react'
import * as THREE from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { RoundedBoxProps } from '@react-three/drei'

/**
 * Drop-in replacement for drei's RoundedBox that shares geometry across
 * instances. Extruding a rounded rectangle with bevels is one of the most
 * expensive geometries built on every scene mount; caching by dimensions keeps
 * repeated buildings and bars from regenerating identical buffers.
 */
const geometryCache = new Map<string, THREE.BufferGeometry>()

function createGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number,
  steps: number,
  smoothness: number,
  bevelSegments: number,
  creaseAngle: number,
): THREE.BufferGeometry {
  const eps = 0.00001
  const shape = new THREE.Shape()
  const r = radius - eps
  shape.absarc(eps, eps, eps, -Math.PI / 2, -Math.PI, true)
  shape.absarc(eps, height - r * 2, eps, Math.PI, Math.PI / 2, true)
  shape.absarc(width - r * 2, height - r * 2, eps, Math.PI / 2, 0, true)
  shape.absarc(width - r * 2, eps, eps, 0, -Math.PI / 2, true)

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - radius * 2,
    bevelEnabled: true,
    bevelSegments: bevelSegments * 2,
    steps,
    bevelSize: radius - eps,
    bevelThickness: radius,
    curveSegments: smoothness,
  })
  geometry.center()
  const creased = toCreasedNormals(geometry, creaseAngle)
  if (creased !== geometry) geometry.dispose()
  return creased
}

export const RoundedBox = forwardRef<THREE.Mesh, RoundedBoxProps>(function RoundedBox(
  {
    args: [width = 1, height = 1, depth = 1] = [],
    radius = 0.05,
    steps = 1,
    smoothness = 4,
    bevelSegments = 4,
    creaseAngle = 0.4,
    children,
    ...rest
  },
  ref,
) {
  const geometry = useMemo(() => {
    const key = [width, height, depth, radius, steps, smoothness, bevelSegments, creaseAngle].join(
      '|',
    )
    const cached = geometryCache.get(key)
    if (cached) return cached
    const created = createGeometry(
      width,
      height,
      depth,
      radius,
      steps,
      smoothness,
      bevelSegments,
      creaseAngle,
    )
    geometryCache.set(key, created)
    return created
  }, [width, height, depth, radius, steps, smoothness, bevelSegments, creaseAngle])

  return (
    <mesh ref={ref} {...rest}>
      <primitive object={geometry} attach="geometry" />
      {children}
    </mesh>
  )
})
