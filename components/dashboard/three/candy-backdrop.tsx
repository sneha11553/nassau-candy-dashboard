'use client'

import { Component, useEffect, useState, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import { usePrefersReducedMotion } from './scene-theme'

const CandyBackdropScene = dynamic(
  () => import('./candy-backdrop-canvas').then((mod) => mod.CandyBackdropScene),
  { ssr: false, loading: () => null },
)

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

class BackdropErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.warn('Candy backdrop disabled: WebGL failed to start.', error)
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

/**
 * Decorative floating-candy layer mounted behind the whole dashboard shell.
 * Pointer events are disabled and the WebGL canvas clears to transparent so the
 * page background, cards and text stay untouched.
 */
export function CandyBackdrop() {
  const reduced = usePrefersReducedMotion()
  const [mounted, setMounted] = useState(false)
  const [supported, setSupported] = useState(false)
  const [pageVisible, setPageVisible] = useState(true)

  useEffect(() => {
    setMounted(true)
    setSupported(detectWebGL2())
    const update = () => setPageVisible(!document.hidden)
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{ pointerEvents: 'none' }}
      data-candy-backdrop=""
    >
      {mounted && supported && (
        <BackdropErrorBoundary>
          <CandyBackdropScene reduced={reduced} paused={!pageVisible} />
        </BackdropErrorBoundary>
      )}
    </div>
  )
}
