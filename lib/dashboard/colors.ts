import type { ActionNeeded } from './types'

export const SERIES = {
  revenue: 'var(--chart-1)',
  profit: 'var(--chart-2)',
  negative: 'var(--chart-3)',
  navy: 'var(--chart-4)',
  amber: 'var(--chart-5)',
  muted: 'var(--muted-foreground)',
} as const

export const DIVISION_COLORS: Record<string, string> = {
  Chocolate: 'var(--chart-1)',
  Sugar: 'var(--chart-5)',
  Other: 'var(--chart-4)',
}

export const DIVISION_FALLBACK = 'var(--chart-4)'

export function divisionColor(name: string): string {
  return DIVISION_COLORS[name] ?? DIVISION_FALLBACK
}

export const ACTION_COLORS: Record<ActionNeeded, string> = {
  Maintain: 'var(--chart-1)',
  Repricing: 'var(--chart-5)',
  'Cost Renegotiation': 'var(--chart-4)',
  'Discontinuation Review': 'var(--chart-3)',
}

export const ACTION_ORDER: ActionNeeded[] = [
  'Maintain',
  'Repricing',
  'Cost Renegotiation',
  'Discontinuation Review',
]
