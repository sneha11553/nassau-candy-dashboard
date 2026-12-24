'use client'

import { useEffect, useState } from 'react'

export interface ScenePalette {
  bg: string
  board: string
  boardEdge: string
  grid: string
  building: string
  buildingShade: string
  roof: string
  detail: string
  window: string
  road: string
  roadDash: string
  accent: string
  accent2: string
  positive: string
  warning: string
  negative: string
  text: string
  textMuted: string
  metal: string
  metalDark: string
  concrete: string
  concreteDark: string
  glass: string
  smoke: string
  rubber: string
  timber: string
  carton: string
  chocolate: string
  candyPink: string
  candyMint: string
  candyLemon: string
  candyCoral: string
  foliage: string
}

export const SCENE_PALETTE: ScenePalette = {
  bg: '#eff3fa',
  board: '#dde6f4',
  boardEdge: '#c2d0e6',
  grid: '#c8d6ea',
  building: '#ffffff',
  buildingShade: '#e0e7f3',
  roof: '#a9bbd7',
  detail: '#93a7c6',
  window: '#635bff',
  road: '#c2cee2',
  roadDash: '#ffffff',
  accent: '#635bff',
  accent2: '#3b82f6',
  positive: '#16a34a',
  warning: '#d97706',
  negative: '#dc2626',
  text: '#172033',
  textMuted: '#64748b',
  metal: '#b9c6dc',
  metalDark: '#7689a8',
  concrete: '#e8eef7',
  concreteDark: '#b6c4d9',
  glass: '#9fc0e8',
  smoke: '#f6f8fd',
  rubber: '#3f4b62',
  timber: '#c69c66',
  carton: '#d9b581',
  chocolate: '#8a5a3e',
  candyPink: '#e887ab',
  candyMint: '#4fbd9f',
  candyLemon: '#ecc35a',
  candyCoral: '#ee9272',
  foliage: '#6da58a',
}

export function useSceneTheme(): { palette: ScenePalette } {
  return { palette: SCENE_PALETTE }
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return reduced
}

export function useCoarsePointer(): boolean {
  const [coarse, setCoarse] = useState(false)

  useEffect(() => {
    const query = window.matchMedia('(pointer: coarse)')
    const update = () => setCoarse(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return coarse
}

/** Division colour used by 3D materials (matches the 2D chart tokens). */
export function divisionSceneColor(palette: ScenePalette, division: string): string {
  switch (division) {
    case 'Chocolate':
      return palette.accent
    case 'Sugar':
      return palette.warning
    case 'Other':
      return palette.accent2
    default:
      return palette.detail
  }
}

/**
 * Beacons colour a structure by gross margin relative to the active margin
 * threshold: at/above threshold = positive, within 10 points below = warning.
 */
export function marginSignalColor(
  palette: ScenePalette,
  margin: number,
  threshold: number,
): string {
  if (margin >= threshold) return palette.positive
  if (margin >= threshold - 10) return palette.warning
  return palette.negative
}
