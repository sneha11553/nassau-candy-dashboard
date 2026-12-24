'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

let pending = false
let safetyTimer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

/** Shows the top progress bar as soon as an in-app navigation starts. */
export function beginNavigation() {
  if (pending) return
  pending = true
  emit()
  clearTimeout(safetyTimer)
  safetyTimer = setTimeout(endNavigation, 10000)
}

export function endNavigation() {
  clearTimeout(safetyTimer)
  if (!pending) return
  pending = false
  emit()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot() {
  return pending
}

function getServerSnapshot() {
  return false
}

/**
 * Lightweight global navigation indicator. Link clicks (sidebar, KPI cards,
 * insight links) and programmatic navigations such as selecting a 3D structure
 * mark a transition as pending; it clears as soon as the route commits.
 */
export function NavigationProgress() {
  const pathname = usePathname()
  const isPending = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  useEffect(() => {
    endNavigation()
  }, [pathname])

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }
      const target = event.target instanceof Element ? event.target : null
      const anchor = target?.closest<HTMLAnchorElement>('a[href]')
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return
      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin) return
      if (url.pathname === window.location.pathname && url.search === window.location.search) return
      beginNavigation()
    }
    const handlePopState = () => beginNavigation()

    document.addEventListener('click', handleClick, true)
    window.addEventListener('popstate', handlePopState)
    return () => {
      document.removeEventListener('click', handleClick, true)
      window.removeEventListener('popstate', handlePopState)
    }
  }, [])

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 overflow-hidden"
      >
        <div
          className={cn(
            'nav-progress-bar h-full w-full bg-primary transition-opacity duration-150',
            isPending ? 'opacity-100' : 'opacity-0',
          )}
        />
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {isPending ? 'Loading section…' : ''}
      </span>
    </>
  )
}
