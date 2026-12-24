import type { DateRange } from './types'

const DAY_MS = 86_400_000

export function parseDate(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`)
}

export function toISO(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function addDays(iso: string, days: number): string {
  return toISO(new Date(parseDate(iso).getTime() + days * DAY_MS))
}

export function addMonths(iso: string, months: number): string {
  const d = parseDate(iso)
  const day = d.getUTCDate()
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1))
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate()
  target.setUTCDate(Math.min(day, lastDay))
  return toISO(target)
}

export function startOfMonth(iso: string): string {
  return `${iso.slice(0, 7)}-01`
}

export function endOfMonth(iso: string): string {
  const d = parseDate(iso)
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0))
  return toISO(last)
}

export function daysInMonth(iso: string): number {
  return Number(endOfMonth(iso).slice(8, 10))
}

export function monthDiff(from: string, to: string): number {
  const a = parseDate(from)
  const b = parseDate(to)
  return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth())
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parseDate(to).getTime() - parseDate(from).getTime()) / DAY_MS)
}

export function eachMonth(from: string, to: string): string[] {
  const months: string[] = []
  let cursor = startOfMonth(from)
  const last = to.slice(0, 7)
  while (cursor.slice(0, 7) <= last && months.length < 120) {
    months.push(cursor.slice(0, 7))
    cursor = addMonths(cursor, 1)
  }
  return months
}

/**
 * The comparison window is the full calendar months immediately before the
 * selected range when the range is month-aligned, otherwise an equally long
 * window directly before it.
 */
export function previousRange(from: string, to: string): DateRange {
  if (from > to) return { from, to }
  const start = parseDate(from)
  const end = parseDate(to)
  const aligned = start.getUTCDate() === 1 && end.getUTCDate() === daysInMonth(to)
  if (aligned) {
    const months = monthDiff(from, to) + 1
    const prevEnd = addDays(from, -1)
    return { from: addMonths(startOfMonth(prevEnd), -(months - 1)), to: prevEnd }
  }
  const days = daysBetween(from, to) + 1
  const prevEnd = addDays(from, -1)
  return { from: addDays(prevEnd, -(days - 1)), to: prevEnd }
}

export type PresetId = '3m' | '6m' | '12m' | 'all' | 'custom'

export const PRESETS: { id: Exclude<PresetId, 'custom'>; label: string; months: number | null }[] = [
  { id: '3m', label: 'Last 3 months', months: 3 },
  { id: '6m', label: 'Last 6 months', months: 6 },
  { id: '12m', label: 'Last 12 months', months: 12 },
  { id: 'all', label: 'All time', months: null },
]

export function presetRange(
  preset: Exclude<PresetId, 'custom'>,
  dateMin: string,
  dateMax: string,
): DateRange {
  const config = PRESETS.find((p) => p.id === preset)
  if (!config || config.months === null) return { from: dateMin, to: dateMax }
  const from = startOfMonth(addMonths(startOfMonth(dateMax), -(config.months - 1)))
  return { from: from < dateMin ? dateMin : from, to: dateMax }
}

export function describePreset(from: string, to: string, dateMin: string, dateMax: string): PresetId {
  for (const preset of PRESETS) {
    const range = presetRange(preset.id, dateMin, dateMax)
    if (range.from === from && range.to === to) return preset.id
  }
  return 'custom'
}
