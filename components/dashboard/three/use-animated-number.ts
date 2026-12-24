'use client'

import { useEffect, useRef, useState } from 'react'
import { usePrefersReducedMotion } from './scene-theme'

// Remembers the last value shown for each KPI so a remounted section resumes
// from the number the user already saw instead of re-counting up from zero.
const lastShown = new Map<string, number>()

/** Eases a numeric value toward its target; snaps instantly for reduced motion. */
export function useAnimatedNumber(target: number, duration = 850, key?: string): number {
  const reduced = usePrefersReducedMotion()
  const remembered = key !== undefined ? lastShown.get(key) : undefined
  const [display, setDisplay] = useState(remembered ?? 0)
  const current = useRef(remembered ?? 0)

  useEffect(() => {
    if (reduced || !Number.isFinite(target)) {
      current.current = target
      if (key !== undefined) lastShown.set(key, target)
      setDisplay(target)
      return
    }
    const from = current.current
    const delta = target - from
    if (Math.abs(delta) < 0.0001) {
      current.current = target
      if (key !== undefined) lastShown.set(key, target)
      setDisplay(target)
      return
    }
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      const value = from + delta * eased
      current.current = value
      if (key !== undefined) lastShown.set(key, value)
      setDisplay(value)
      if (progress < 1) frame = requestAnimationFrame(tick)
      else {
        current.current = target
        if (key !== undefined) lastShown.set(key, target)
        setDisplay(target)
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, duration, reduced, key])

  return display
}
