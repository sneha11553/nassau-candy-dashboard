'use client'

import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  type ComponentRef,
  type ReactNode,
} from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { useCoarsePointer, usePrefersReducedMotion, useSceneTheme } from './scene-theme'
import type { StageSnapshot } from './stage-host'

type OrbitRef = ComponentRef<typeof OrbitControls>

const DEFAULT_FRAME: [number, number] = [28, 21]
const DEFAULT_TARGET: [number, number, number] = [0, 1.1, 0]
const HOME_POSITION = new THREE.Vector3(18, 15.5, 18)
const SHADOW_INTERVAL_MS = 350
const SHADOW_INTERVAL_REDUCED_MS = 2000

function SceneLights() {
  const { palette } = useSceneTheme()
  return (
    <>
      <ambientLight intensity={0.34} color="#ffffff" />
      <hemisphereLight args={['#ffffff', '#b3c2dc', 0.52]} />
      <directionalLight
        position={[12, 19, 8]}
        intensity={2.2}
        color="#fff8ee"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-16.5}
        shadow-camera-right={16.5}
        shadow-camera-top={16.5}
        shadow-camera-bottom={-16.5}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <directionalLight
        position={[-8, 7, 14]}
        intensity={0.3}
        color={palette.accent2}
      />
      <directionalLight
        position={[-12, 6, -10]}
        intensity={0.18}
        color={palette.accent}
      />
    </>
  )
}

/**
 * Camera rig shared by every section. The home view is derived from the active
 * stage's framing, so switching sections re-frames the camera without
 * recreating the renderer. Dependencies are primitive values so a parent
 * re-render (for example hovering a structure) never snaps the camera back.
 */
function StageCamera({
  id,
  frame,
  zoomScale,
  target,
  resetSignal,
}: {
  id: string | null
  frame: [number, number]
  zoomScale: number
  target: [number, number, number]
  resetSignal: number
}) {
  const { camera, size } = useThree()
  const controls = useRef<OrbitRef>(null)
  const reduced = usePrefersReducedMotion()
  const coarse = useCoarsePointer()
  const resetting = useRef(false)

  const [frameWidth, frameHeight] = frame
  const [targetX, targetY, targetZ] = target
  const homeTarget = useMemo(
    () => new THREE.Vector3(targetX, targetY, targetZ),
    [targetX, targetY, targetZ],
  )
  const ready = size.width > 0 && size.height > 0
  const homeZoom = Math.max(
    8,
    Math.min(size.width / frameWidth, size.height / frameHeight) * zoomScale,
  )

  useEffect(() => {
    if (!ready) return
    const cam = camera as THREE.OrthographicCamera
    cam.zoom = homeZoom
    cam.position.copy(HOME_POSITION)
    cam.lookAt(homeTarget)
    cam.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const control = controls.current
    if (control) {
      control.target.copy(homeTarget)
      control.update()
    }
    resetting.current = false
  }, [camera, homeTarget, homeZoom, id, ready])

  useEffect(() => {
    if (resetSignal > 0) resetting.current = true
  }, [resetSignal])

  useFrame((_, delta) => {
    const control = controls.current
    if (!control || !resetting.current) return
    const cam = camera as THREE.OrthographicCamera
    const k = reduced ? 1 : 1 - Math.exp(-delta * 6.5)
    cam.position.lerp(HOME_POSITION, k)
    cam.zoom = THREE.MathUtils.lerp(cam.zoom, homeZoom, k)
    control.target.lerp(homeTarget, k)
    cam.updateProjectionMatrix()
    control.update()
    const settled =
      cam.position.distanceTo(HOME_POSITION) < 0.04 && Math.abs(cam.zoom - homeZoom) < 0.04
    if (reduced || settled) resetting.current = false
  })

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableRotate={!coarse}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.55}
      zoomSpeed={0.75}
      minZoom={9}
      maxZoom={90}
      minPolarAngle={Math.PI * 0.2}
      maxPolarAngle={Math.PI * 0.42}
      minAzimuthAngle={0.12}
      maxAzimuthAngle={1.46}
    />
  )
}

/**
 * Shadow maps only need to refresh when geometry moves. Decorations animate at
 * moderate speeds, so re-rendering the depth map a few times per second (plus
 * immediately when a new section's scene mounts) looks identical to per-frame
 * updates while removing most of the shadow pass cost.
 */
function ShadowScheduler({ active, stageId }: { active: boolean; stageId: string | null }) {
  const gl = useThree((state) => state.gl)
  const reduced = usePrefersReducedMotion()
  const lastUpdate = useRef(0)

  useEffect(() => {
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
    return () => {
      gl.shadowMap.autoUpdate = true
    }
  }, [gl])

  useEffect(() => {
    lastUpdate.current = 0
    gl.shadowMap.needsUpdate = true
  }, [gl, stageId])

  useFrame(() => {
    if (!active) return
    const now = performance.now()
    const interval = reduced ? SHADOW_INTERVAL_REDUCED_MS : SHADOW_INTERVAL_MS
    if (now - lastUpdate.current < interval) return
    lastUpdate.current = now
    gl.shadowMap.needsUpdate = true
  })

  return null
}

/** Reports when the first frame containing the active section's scene has rendered. */
function StageReadyProbe({
  stageId,
  onReady,
}: {
  stageId: string | null
  onReady: (id: string) => void
}) {
  const fired = useRef<string | null>(null)

  useFrame(() => {
    if (!stageId || fired.current === stageId) return
    fired.current = stageId
    onReady(stageId)
  })

  return null
}

class SceneErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error('3D scene failed to start; showing the data fallback.', error)
    this.props.onError()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

export function StageCanvas({
  stage,
  active,
  pageVisible,
  onReady,
  onError,
}: {
  stage: StageSnapshot | null
  active: boolean
  pageVisible: boolean
  onReady: (id: string) => void
  onError: () => void
}) {
  const { palette } = useSceneTheme()

  return (
    <SceneErrorBoundary onError={onError}>
      <Canvas
        orthographic
        shadows="percentage"
        dpr={[1, 1.5]}
        frameloop={active && pageVisible ? 'always' : 'never'}
        camera={{ position: [18, 15.5, 18], zoom: 30, near: -200, far: 400 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        className="touch-none"
      >
        <color attach="background" args={[palette.bg]} />
        <SceneLights />
        <StageCamera
          id={stage?.id ?? null}
          frame={stage?.frame ?? DEFAULT_FRAME}
          zoomScale={stage?.zoomScale ?? 1}
          target={stage?.target ?? DEFAULT_TARGET}
          resetSignal={stage?.resetSignal ?? 0}
        />
        <ShadowScheduler active={active && pageVisible} stageId={stage?.id ?? null} />
        <StageReadyProbe stageId={stage?.id ?? null} onReady={onReady} />
        <Suspense fallback={null}>{stage?.scene}</Suspense>
      </Canvas>
    </SceneErrorBoundary>
  )
}
