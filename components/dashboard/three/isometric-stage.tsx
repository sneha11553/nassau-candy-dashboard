'use client'

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Loader2, RotateCcw } from 'lucide-react'
import { useCoarsePointer } from './scene-theme'
import { useStageHostActions, useStageHostState } from './stage-host'
import { cn } from '@/lib/utils'

interface IsometricStageProps {
  /** Accessible summary of what the 3D scene shows (screen readers cannot see the canvas). */
  ariaLabel: string
  children: ReactNode
  className?: string
  heightClass?: string
  /** World extents [width, height] that must fit inside the viewport at default zoom. */
  frame?: [number, number]
  /** Multiplier on the fitted orthographic zoom (default 1). */
  zoomScale?: number
  /** Look-at point of the scene. */
  target?: [number, number, number]
  /** DOM overlay rendered above the canvas (HUDs, floating cards). Pointer events are off by default. */
  overlay?: ReactNode
  /** Legend / interaction hints rendered along the bottom edge. */
  footer?: ReactNode
  badge?: ReactNode
  resetLabel?: string
}

const HINTS = 'Drag to orbit · Scroll to zoom'
const DEFAULT_FRAME: [number, number] = [28, 21]
const DEFAULT_TARGET: [number, number, number] = [0, 1.1, 0]

function SceneFallback() {
  return (
    <div className="absolute inset-0 grid place-items-center px-6 text-center">
      <div className="max-w-sm">
        <p className="font-display text-[15px] font-semibold text-foreground">
          3D view is unavailable
        </p>
        <p className="mt-1.5 text-[12.5px] leading-5 text-muted-foreground">
          WebGL could not start in this browser, so the isometric visualization cannot be
          rendered. Every metric and comparison remains available in the charts and tables
          below.
        </p>
      </div>
    </div>
  )
}

/**
 * DOM frame for a 3D section. The WebGL renderer itself lives in
 * {@link StageHostProvider}: this component claims a slot inside its frame,
 * publishes the section's scene graph once per render, and renders the HUD,
 * legend and loading states. Navigating away simply releases the slot — the
 * shared renderer stays alive for the next section.
 */
export function IsometricStage({
  ariaLabel,
  children,
  className,
  heightClass = 'h-[clamp(460px,62vh,680px)]',
  frame = DEFAULT_FRAME,
  zoomScale = 1,
  target = DEFAULT_TARGET,
  overlay,
  footer,
  badge,
  resetLabel = 'Reset view',
}: IsometricStageProps) {
  const coarse = useCoarsePointer()
  const id = useId()
  const slotRef = useRef<HTMLDivElement>(null)
  const [resetSignal, setResetSignal] = useState(0)
  const actions = useStageHostActions()
  const { support, failed, readyId } = useStageHostState()

  const canRender3d = support === 'ok' && !failed
  const ready = readyId === id

  useLayoutEffect(() => {
    if (!canRender3d) return
    const slot = slotRef.current
    if (!slot) return
    actions.attachSlot(id, slot)
    return () => actions.detachSlot(id)
  }, [actions, canRender3d, id])

  // Publish the latest scene + camera framing after every render so the shared
  // canvas always paints the section's current state.
  useLayoutEffect(() => {
    if (!canRender3d || !slotRef.current) return
    actions.publishStage({ id, frame, zoomScale, target, resetSignal, scene: children })
  })

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'scene-surface relative isolate overflow-hidden rounded-xl border border-border',
        heightClass,
        className,
      )}
    >
      {canRender3d && <div ref={slotRef} className="absolute inset-0" aria-hidden="true" />}

      {support === 'pending' && (
        <div className="absolute inset-0 grid place-items-center">
          <span className="inline-flex items-center gap-2 text-[12.5px] text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Preparing isometric scene…
          </span>
        </div>
      )}

      {(support === 'unavailable' || failed) && <SceneFallback />}

      {canRender3d && !ready && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/90 px-3.5 py-1.5 text-[12px] font-medium text-muted-foreground shadow-panel backdrop-blur">
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            Rendering 3D environment…
          </span>
        </div>
      )}

      {overlay && (
        <div className="pointer-events-none absolute inset-0 z-10">{overlay}</div>
      )}

      <div className="pointer-events-none absolute top-3 left-3 z-20 flex max-w-[70%] flex-wrap items-center gap-2">
        {badge}
      </div>

      {canRender3d && (
        <button
          type="button"
          onClick={() => setResetSignal((value) => value + 1)}
          className="absolute top-3 right-3 z-20 inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card/85 px-2.5 text-[12px] font-medium text-foreground shadow-panel backdrop-blur transition-colors hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          {resetLabel}
        </button>
      )}

      {footer && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-border/70 bg-card/80 px-3.5 py-2 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] leading-4 text-muted-foreground">
            {footer}
          </div>
          {canRender3d && !coarse && (
            <span className="hidden text-[11px] leading-4 text-muted-foreground sm:inline">
              {HINTS}
            </span>
          )}
        </div>
      )}

      <span className="sr-only">{ariaLabel}</span>
    </div>
  )
}

export function StageBadge({
  children,
  tone = 'brand',
}: {
  children: ReactNode
  tone?: 'brand' | 'neutral' | 'simulated'
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] leading-4 font-medium shadow-panel backdrop-blur',
        tone === 'simulated'
          ? 'border-dashed border-primary/50 bg-card/85 text-brand'
          : tone === 'brand'
            ? 'border-primary/30 bg-card/85 text-brand'
            : 'border-border bg-card/85 text-muted-foreground',
      )}
    >
      {children}
    </span>
  )
}
