'use client'

import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const CAMERA_Z = 10
const FOV = 42
const FAR_Z = -4.6
const NEAR_Z = 2.2

type CandyKind = 'chocolate' | 'gummy' | 'bean' | 'lollipop' | 'wrapped'

interface CandySpec {
  id: number
  kind: CandyKind
  nx: number
  ny: number
  z: number
  size: number
  rot: [number, number, number]
  spin: [number, number, number]
  bobAmp: number
  bobSpeed: number
  phase: number
  color: number
}

interface CandyPalette {
  candy: string[]
  gummy: string[]
  chocolate: string
  chocolateTop: string
  drizzle: string
  stick: string
  swirl: string
}

const CANDY_PALETTE: CandyPalette = {
  candy: ['#f27fa8', '#35bda0', '#efbb3f', '#f28c62', '#9275f5', '#4ea6f5'],
  gummy: ['#ee5f93', '#22b394', '#f0a52f', '#f07048', '#7b5cea', '#3c98e8'],
  chocolate: '#7d4a2e',
  chocolateTop: '#95603f',
  drizzle: '#f5e4c8',
  stick: '#f4efe4',
  swirl: '#fff4f8',
}

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const COLS = 6
const ROWS = 5
const KINDS: CandyKind[] = ['chocolate', 'gummy', 'bean', 'lollipop', 'wrapped']
const BASE_SIZE: Record<CandyKind, number> = {
  chocolate: 0.62,
  gummy: 0.78,
  bean: 0.7,
  lollipop: 0.72,
  wrapped: 0.64,
}

/** Deterministic jittered grid so the field is balanced on every load and resize. */
function createSpecs(): CandySpec[] {
  const rand = mulberry32(0x4e415353)
  const specs: CandySpec[] = []
  let id = 0
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const kind = KINDS[(col * 2 + row * 3) % KINDS.length]
      const jx = (rand() - 0.5) * 0.8
      const jy = (rand() - 0.5) * 0.7
      const nx = ((col + 0.5 + jx) / COLS) * 2 - 1
      const ny = ((row + 0.5 + jy) / ROWS) * 2 - 1
      const z = FAR_Z + rand() * (NEAR_Z - FAR_Z)
      const depth = (z - FAR_Z) / (NEAR_Z - FAR_Z)
      specs.push({
        id: id++,
        kind,
        nx,
        ny,
        z,
        size: BASE_SIZE[kind] * (0.82 + rand() * 0.42) * (0.88 + depth * 0.22),
        rot: [rand() * Math.PI * 2, rand() * Math.PI * 2, rand() * Math.PI * 2],
        spin: [(rand() - 0.5) * 0.36, (rand() - 0.5) * 0.36, (rand() - 0.5) * 0.36],
        bobAmp: 0.1 + rand() * 0.22,
        bobSpeed: 0.22 + rand() * 0.32,
        phase: rand() * Math.PI * 2,
        color: Math.floor(rand() * 6),
      })
    }
  }
  return specs
}

const SPECS = createSpecs()

interface CandyGeometry {
  sphere: THREE.SphereGeometry
  box: THREE.BoxGeometry
  capsule: THREE.CapsuleGeometry
  cone: THREE.ConeGeometry
  stick: THREE.CylinderGeometry
  disc: THREE.CylinderGeometry
  swirlOuter: THREE.TorusGeometry
  swirlInner: THREE.TorusGeometry
  gummy: THREE.BufferGeometry
}

/** All candies share one small set of geometries; the gummy bear is merged into a single mesh. */
function createCandyGeometry(): CandyGeometry {
  const sphere = new THREE.SphereGeometry(1, 20, 14)
  const box = new THREE.BoxGeometry(1, 1, 1)
  const capsule = new THREE.CapsuleGeometry(0.26, 0.82, 6, 14)
  const cone = new THREE.ConeGeometry(1, 1, 16)
  const stick = new THREE.CylinderGeometry(0.05, 0.05, 0.95, 10)
  const disc = new THREE.CylinderGeometry(0.46, 0.46, 0.14, 30)
  const swirlOuter = new THREE.TorusGeometry(0.28, 0.045, 8, 26)
  const swirlInner = new THREE.TorusGeometry(0.11, 0.04, 8, 18)

  const gummyParts: THREE.BufferGeometry[] = []
  const part = (scale: [number, number, number], pos: [number, number, number], rotZ = 0) => {
    const geometry = new THREE.SphereGeometry(1, 14, 10)
    geometry.scale(scale[0], scale[1], scale[2])
    if (rotZ) geometry.rotateZ(rotZ)
    geometry.translate(pos[0], pos[1], pos[2])
    gummyParts.push(geometry)
  }
  part([0.4, 0.46, 0.32], [0, -0.1, 0])
  part([0.31, 0.29, 0.27], [0, 0.36, 0.02])
  part([0.12, 0.12, 0.1], [-0.2, 0.56, 0])
  part([0.12, 0.12, 0.1], [0.2, 0.56, 0])
  part([0.13, 0.23, 0.13], [-0.37, 0.06, 0.04], 0.55)
  part([0.13, 0.23, 0.13], [0.37, 0.06, 0.04], -0.55)
  part([0.16, 0.2, 0.18], [-0.19, -0.45, 0.05])
  part([0.16, 0.2, 0.18], [0.19, -0.45, 0.05])
  const gummy = mergeGeometries(gummyParts, false) ?? gummyParts[0]
  for (const geometry of gummyParts) {
    if (geometry !== gummy) geometry.dispose()
  }

  return { sphere, box, capsule, cone, stick, disc, swirlOuter, swirlInner, gummy }
}

const WHITE = new THREE.Color('#ffffff')

function lighten(color: string, amount: number) {
  return new THREE.Color(color).lerp(WHITE, amount).getStyle()
}

function standardMaterial(color: string, roughness = 0.32, metalness = 0.04) {
  return {
    color,
    emissive: color,
    emissiveIntensity: 0.05,
    roughness,
    metalness,
  }
}

function lightenedMaterial(color: string, amount: number, roughness = 0.3) {
  return standardMaterial(lighten(color, amount), roughness)
}

function Chocolate({
  geo,
  palette,
}: {
  geo: CandyGeometry
  palette: CandyPalette
}) {
  return (
    <>
      <mesh geometry={geo.box} scale={[0.96, 0.24, 0.96]}>
        <meshStandardMaterial {...standardMaterial(palette.chocolate, 0.44)} />
      </mesh>
      <mesh geometry={geo.box} position={[0, 0.135, 0]} scale={[0.78, 0.06, 0.78]}>
        <meshStandardMaterial {...standardMaterial(palette.chocolateTop, 0.36)} />
      </mesh>
      <mesh
        geometry={geo.box}
        position={[0, 0.185, 0]}
        rotation={[0, 0.72, 0]}
        scale={[0.84, 0.045, 0.09]}
      >
        <meshStandardMaterial {...standardMaterial(palette.drizzle, 0.4)} />
      </mesh>
      <mesh
        geometry={geo.box}
        position={[0, 0.185, 0]}
        rotation={[0, -0.72, 0]}
        scale={[0.84, 0.045, 0.09]}
      >
        <meshStandardMaterial {...standardMaterial(palette.drizzle, 0.4)} />
      </mesh>
    </>
  )
}

function Gummy({
  geo,
  color,
}: {
  geo: CandyGeometry
  color: string
}) {
  return (
    <mesh geometry={geo.gummy}>
      <meshStandardMaterial
        {...standardMaterial(color, 0.2)}
        transparent
        opacity={0.94}
      />
    </mesh>
  )
}

function Bean({ geo, color }: { geo: CandyGeometry; color: string }) {
  return (
    <mesh geometry={geo.capsule} scale={[0.85, 0.8, 0.85]}>
      <meshStandardMaterial {...standardMaterial(color, 0.16)} />
    </mesh>
  )
}

function Lollipop({
  geo,
  color,
  palette,
}: {
  geo: CandyGeometry
  color: string
  palette: CandyPalette
}) {
  return (
    <>
      <mesh geometry={geo.stick} position={[0, -0.52, 0]}>
        <meshStandardMaterial {...standardMaterial(palette.stick, 0.55)} />
      </mesh>
      <mesh geometry={geo.disc} position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <meshStandardMaterial {...standardMaterial(color, 0.2)} />
      </mesh>
      <mesh geometry={geo.swirlOuter} position={[0, 0.14, 0.085]}>
        <meshStandardMaterial {...lightenedMaterial(color, 0.72)} />
      </mesh>
      <mesh geometry={geo.swirlInner} position={[0, 0.14, 0.085]}>
        <meshStandardMaterial {...lightenedMaterial(color, 0.72)} />
      </mesh>
    </>
  )
}

function WrappedCandy({
  geo,
  color,
}: {
  geo: CandyGeometry
  color: string
}) {
  return (
    <>
      <mesh geometry={geo.sphere} scale={[0.48, 0.4, 0.4]}>
        <meshStandardMaterial {...standardMaterial(color, 0.22)} />
      </mesh>
      <mesh
        geometry={geo.cone}
        position={[0.56, 0, 0]}
        rotation={[0, 0, -Math.PI / 2]}
        scale={[0.27, 0.44, 0.27]}
      >
        <meshStandardMaterial {...lightenedMaterial(color, 0.24)} />
      </mesh>
      <mesh
        geometry={geo.cone}
        position={[-0.56, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        scale={[0.27, 0.44, 0.27]}
      >
        <meshStandardMaterial {...lightenedMaterial(color, 0.24)} />
      </mesh>
    </>
  )
}

function Candy({
  spec,
  aspect,
  reduced,
  geo,
  palette,
}: {
  spec: CandySpec
  aspect: number
  reduced: boolean
  geo: CandyGeometry
  palette: CandyPalette
}) {
  const group = useRef<THREE.Group>(null)
  const halfHeight = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * (CAMERA_Z - spec.z)
  const halfWidth = halfHeight * aspect
  const baseX = spec.nx * halfWidth * 0.94
  const baseY = spec.ny * halfHeight * 0.9

  useFrame(({ clock }) => {
    const node = group.current
    if (!node) return
    if (reduced) {
      node.position.set(baseX, baseY, spec.z)
      node.rotation.set(spec.rot[0], spec.rot[1], spec.rot[2])
      return
    }
    const t = clock.elapsedTime
    node.position.set(
      baseX + Math.sin(t * 0.13 + spec.phase) * halfWidth * 0.018,
      baseY + Math.sin(t * spec.bobSpeed + spec.phase) * spec.bobAmp,
      spec.z,
    )
    node.rotation.set(
      spec.rot[0] + t * spec.spin[0],
      spec.rot[1] + t * spec.spin[1],
      spec.rot[2] + t * spec.spin[2],
    )
  })

  const candyColor = palette.candy[spec.color % palette.candy.length]
  const gummyColor = palette.gummy[spec.color % palette.gummy.length]

  return (
    <group ref={group} position={[baseX, baseY, spec.z]} scale={spec.size}>
      {spec.kind === 'chocolate' && <Chocolate geo={geo} palette={palette} />}
      {spec.kind === 'gummy' && <Gummy geo={geo} color={gummyColor} />}
      {spec.kind === 'bean' && <Bean geo={geo} color={candyColor} />}
      {spec.kind === 'lollipop' && (
        <Lollipop geo={geo} color={candyColor} palette={palette} />
      )}
      {spec.kind === 'wrapped' && <WrappedCandy geo={geo} color={candyColor} />}
    </group>
  )
}

function Lights() {
  return (
    <>
      <ambientLight intensity={0.9} />
      <hemisphereLight args={['#ffffff', '#d6dceb', 0.55]} />
      <directionalLight position={[5, 7, 9]} intensity={1.5} color="#fff9f0" />
      <directionalLight position={[-7, 2, 6]} intensity={0.6} color="#dbe4ff" />
    </>
  )
}

/** Demand-mode rendering needs an explicit invalidate when the viewport changes. */
function InvalidateOnChange({ token }: { token: string }) {
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    invalidate()
  }, [invalidate, token])
  return null
}

function CandyCloud({ reduced }: { reduced: boolean }) {
  const size = useThree((state) => state.size)
  const geo = useMemo(createCandyGeometry, [])

  useEffect(
    () => () => {
      geo.sphere.dispose()
      geo.box.dispose()
      geo.capsule.dispose()
      geo.cone.dispose()
      geo.stick.dispose()
      geo.disc.dispose()
      geo.swirlOuter.dispose()
      geo.swirlInner.dispose()
      geo.gummy.dispose()
    },
    [geo],
  )

  const palette = CANDY_PALETTE
  const aspect = Math.min(3, Math.max(0.5, size.width / Math.max(1, size.height)))

  return (
    <>
      <Lights />
      {SPECS.map((spec) => (
        <Candy
          key={spec.id}
          spec={spec}
          aspect={aspect}
          reduced={reduced}
          geo={geo}
          palette={palette}
        />
      ))}
      <InvalidateOnChange token={`${size.width}x${size.height}`} />
    </>
  )
}

export function CandyBackdropScene({
  reduced,
  paused,
}: {
  reduced: boolean
  paused: boolean
}): ReactNode {
  return (
    <Canvas
      flat
      dpr={[1, 1.25]}
      frameloop={paused ? 'never' : reduced ? 'demand' : 'always'}
      camera={{ position: [0, 0, CAMERA_Z], fov: FOV, near: 0.1, far: 60 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'low-power', stencil: false }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0)
      }}
      style={{ background: 'transparent', pointerEvents: 'none' }}
    >
      <CandyCloud reduced={reduced} />
    </Canvas>
  )
}
