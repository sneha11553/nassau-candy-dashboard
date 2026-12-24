const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const usdCents = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const number = new Intl.NumberFormat('en-US')

export function formatCurrency(value: number, options?: { cents?: boolean }): string {
  if (!Number.isFinite(value)) return '—'
  return options?.cents ? usdCents.format(value) : usd.format(value)
}

export function formatSignedCurrency(value: number, options?: { cents?: boolean }): string {
  if (!Number.isFinite(value)) return '—'
  const body = formatCurrency(Math.abs(value), options)
  if (value === 0) return body
  return `${value > 0 ? '+' : '−'}${body}`
}

/** Compact money for axis ticks and dense cards: $83.8K, $1.2M. */
export function formatCompactCurrency(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const abs = Math.abs(value)
  const sign = value < 0 ? '−' : ''
  if (abs >= 1_000_000) return `${sign}$${trim(abs / 1_000_000, 2)}M`
  if (abs >= 1_000) return `${sign}$${trim(abs / 1_000, 1)}K`
  return `${sign}$${Math.round(abs).toLocaleString('en-US')}`
}

function trim(value: number, digits: number): string {
  return value
    .toFixed(digits)
    .replace(/\.0+$/, '')
    .replace(/(\.\d*?)0+$/, '$1')
}

export function formatNumber(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return '—'
  return value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

export function formatPercent(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return '—'
  return `${value.toFixed(digits)}%`
}

export function formatSignedPercent(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return '—'
  const body = `${Math.abs(value).toFixed(digits)}%`
  if (value === 0) return body
  return `${value > 0 ? '+' : '−'}${body}`
}

export function formatPoints(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return '—'
  const body = `${Math.abs(value).toFixed(digits)} pts`
  if (value === 0) return body
  return `${value > 0 ? '+' : '−'}${body}`
}

const monthShort = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' })
const monthShortYear = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  year: '2-digit',
  timeZone: 'UTC',
})
const monthLong = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
const dayMonth = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const fullDate = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})
const timestampFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

function monthDate(month: string): Date {
  return new Date(`${month}-01T00:00:00.000Z`)
}

export function formatMonthShort(month: string): string {
  return monthShort.format(monthDate(month))
}

export function formatMonthShortYear(month: string): string {
  return monthShortYear.format(monthDate(month))
}

export function formatMonthLong(month: string): string {
  return monthLong.format(monthDate(month))
}

export function formatShortDate(iso: string): string {
  return dayMonth.format(new Date(`${iso}T00:00:00.000Z`))
}

export function formatFullDate(iso: string): string {
  return fullDate.format(new Date(`${iso}T00:00:00.000Z`))
}

export function formatDateRange(from: string, to: string): string {
  if (from === to) return formatFullDate(from)
  const sameYear = from.slice(0, 4) === to.slice(0, 4)
  if (sameYear) {
    return `${formatShortDate(from).replace(/,.*$/, '')} – ${formatFullDate(to)}`
  }
  return `${formatFullDate(from)} – ${formatFullDate(to)}`
}

export function formatTimestamp(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return timestampFormat.format(date)
}

export function formatFileDate(iso: string): string {
  return iso.replaceAll('-', '')
}

/** "Wonka Bar - Milk Chocolate" reads as "Milk Chocolate" on dense axis labels. */
export function shortProductName(name: string): string {
  return name.replace(/^Wonka Bar\s*-\s*/i, '')
}
