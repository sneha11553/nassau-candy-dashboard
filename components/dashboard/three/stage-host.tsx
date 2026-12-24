'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import dynamic from 'next/dynamic'
import { createPortal } from 'react-dom'

const StageCanvas = dynamic(() => import('./stage-canvas').then((mod) => mod.StageCanvas), {
  ssr: false,
  loading: () => null,
})

export type StageSupport = 'pending' | 'ok' | 'unavailable'

export interface StageConfig {
  /** World extents [width, height] that must fit inside the viewport at default zoom. */
  frame: [number, number]
  /** Multiplier on the fitted orthographic zoom. */
  zoomScale: number
  /** Look-at point of the scene. */
  target: [number, number, number]
  /** Increment to animate the camera back to the home view. */
  resetSignal: number
}

export interface StageSnapshot extends StageConfig {
  id: string
  /** R3F scene graph for the active section. */
  scene: ReactNode
}

interface StageHostActions {
  attachSlot: (id: string, slot: HTMLElement) => void
  detachSlot: (id: string) => void
  publishStage: (snapshot: StageSnapshot) => void
}

interface StageHostState {
  /** WebGL2 availability, probed once for the whole app lifetime. */
  support: StageSupport
  /** True when the persistent renderer failed and every stage should show the data fallback. */
  failed: boolean
  /** Id of the stage whose first frame has been rendered with the active scene. */
  readyId: string | null
  /** Id of the stage currently owning the canvas. */
  activeId: string | null
}

const ActionsContext = createContext<StageHostActions | null>(null)
const StateContext = createContext<StageHostState | null>(null)

/** three.js r163+ requires WebGL2, so probe that instead of WebGL1. */
function detectWebGL2(): boolean {
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2')
    if (!context) return false
    context.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

/**
 * Owns the single WebGL canvas used by every dashboard section.
 *
 * The renderer, camera, lights and OrbitControls stay mounted for the lifetime
 * of the app; navigating between routes only swaps the scene graph painted
 * inside it and moves the canvas element into the new stage's DOM slot. That
 * keeps shaders, textures and GPU buffers warm instead of rebuilding a fresh
 * WebGL context on every sidebar click.
 */
export function StageHostProvider({ children }: { children: ReactNode }) {
  const [support, setSupport] = useState<StageSupport>('pending')
  const [failed, setFailed] = useState(false)
  const [stage, setStage] = useState<StageSnapshot | null>(null)
  const [readyId, setReadyId] = useState<string | null>(null)
  const [activeSlotId, setActiveSlotId] = useState<string | null>(null)
  const [booted, setBooted] = useState(false)
  const [pageVisible, setPageVisible] = useState(true)
  const [hostEl, setHostEl] = useState<HTMLDivElement | null>(null)

  const slotsRef = useRef(new Map<string, HTMLElement>())

  useEffect(() => {
    setSupport(detectWebGL2() ? 'ok' : 'unavailable')
  }, [])

  useEffect(() => {
    const update = () => setPageVisible(!document.hidden)
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])

  // The canvas host lives outside React's tree so it can be reparented between
  // stage slots without React ever unmounting the canvas.
  useEffect(() => {
    const element = document.createElement('div')
    element.className = 'absolute inset-0 touch-none'
    element.style.pointerEvents = 'none'
    element.dataset.stageHost = ''
    setHostEl(element)
    return () => {
      element.remove()
    }
  }, [])

  const actions = useMemo<StageHostActions>(
    () => ({
      attachSlot: (id, slot) => {
        slotsRef.current.set(id, slot)
        setActiveSlotId(id)
        setBooted(true)
      },
      detachSlot: (id) => {
        slotsRef.current.delete(id)
        setActiveSlotId((current) => (current === id ? null : current))
        setStage((current) => (current?.id === id ? null : current))
        setReadyId((current) => (current === id ? null : current))
      },
      publishStage: (snapshot) => {
        setStage((current) => {
          if (
            current &&
            current.id === snapshot.id &&
            current.scene === snapshot.scene &&
            current.zoomScale === snapshot.zoomScale &&
            current.resetSignal === snapshot.resetSignal &&
            current.frame[0] === snapshot.frame[0] &&
            current.frame[1] === snapshot.frame[1] &&
            current.target[0] === snapshot.target[0] &&
            current.target[1] === snapshot.target[1] &&
            current.target[2] === snapshot.target[2]
          ) {
            return current
          }
          return snapshot
        })
      },
    }),
    [],
  )

  // A new stage starts unrendered until the renderer has drawn its first frame.
  const stageId = stage?.id ?? null
  useEffect(() => {
    setReadyId((current) => (current === stageId ? current : null))
  }, [stageId])

  const handleReady = useCallback((id: string) => {
    setReadyId((current) => (current === id ? current : id))
  }, [])

  const handleError = useCallback(() => {
    setFailed(true)
  }, [])

  // Move the live canvas element into whichever stage currently owns it.
  useLayoutEffect(() => {
    if (!hostEl) return
    const slot = activeSlotId ? (slotsRef.current.get(activeSlotId) ?? null) : null
    if (slot) {
      if (hostEl.parentElement !== slot) slot.appendChild(hostEl)
    } else if (hostEl.parentElement) {
      hostEl.remove()
    }
  }, [hostEl, activeSlotId, support, failed, booted])

  const activeId = activeSlotId && stage?.id === activeSlotId ? activeSlotId : null
  // Keep the canvas hidden until the new section has actually rendered, so the
  // previous section's last frame never flashes inside the new stage frame.
  const stageVisible = activeId !== null && readyId === activeId

  useLayoutEffect(() => {
    if (!hostEl) return
    hostEl.style.opacity = stageVisible ? '1' : '0'
    hostEl.style.pointerEvents = stageVisible ? 'auto' : 'none'
  }, [hostEl, stageVisible])

  const state = useMemo<StageHostState>(
    () => ({ support, failed, readyId, activeId }),
    [support, failed, readyId, activeId],
  )

  return (
    <ActionsContext.Provider value={actions}>
      <StateContext.Provider value={state}>
        {children}
        {hostEl &&
          support === 'ok' &&
          !failed &&
          booted &&
          createPortal(
            <StageCanvas
              stage={stage}
              active={activeId !== null}
              pageVisible={pageVisible}
              onReady={handleReady}
              onError={handleError}
            />,
            hostEl,
          )}
      </StateContext.Provider>
    </ActionsContext.Provider>
  )
}

export function useStageHostActions(): StageHostActions {
  const context = useContext(ActionsContext)
  if (!context) throw new Error('useStageHostActions must be used inside StageHostProvider')
  return context
}

export function useStageHostState(): StageHostState {
  const context = useContext(StateContext)
  if (!context) throw new Error('useStageHostState must be used inside StageHostProvider')
  return context
}
