'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import useSWR from 'swr'
import {
  describePreset,
  presetRange,
  previousRange,
  type PresetId,
} from '@/lib/dashboard/dates'
import {
  buildProductTable,
  computeMonthly,
  computeTotals,
} from '@/lib/dashboard/metrics'
import type {
  Dataset,
  DatasetMeta,
  DateRange,
  MonthlyPoint,
  OrderRow,
  ProductRow,
  Totals,
} from '@/lib/dashboard/types'

export const DEFAULT_MARGIN_THRESHOLD = 40
const DEFAULT_PRESET: Exclude<PresetId, 'custom'> = '12m'

export interface ResolvedFilters {
  from: string
  to: string
  preset: PresetId
  divisions: string[]
  marginThreshold: number
  search: string
}

export interface ViewModel {
  rows: OrderRow[]
  previousRows: OrderRow[]
  previousRange: DateRange
  hasPrevious: boolean
  totals: Totals
  previousTotals: Totals | null
  products: ProductRow[]
  monthly: MonthlyPoint[]
}

export interface FilterActions {
  setPreset: (preset: Exclude<PresetId, 'custom'>) => void
  setRange: (range: DateRange) => void
  toggleDivision: (division: string) => void
  setDivisions: (divisions: string[]) => void
  setMarginThreshold: (value: number) => void
  setSearch: (value: string) => void
  resetFilters: () => void
}

interface DashboardContextValue {
  status: 'loading' | 'ready' | 'error'
  error: Error | null
  retry: () => void
  meta: DatasetMeta | null
  filters: ResolvedFilters | null
  actions: FilterActions
  view: ViewModel | null
}

const DashboardContext = createContext<DashboardContextValue | null>(null)

async function fetchDataset(url: string): Promise<Dataset> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Could not load the dataset (HTTP ${response.status})`)
  return (await response.json()) as Dataset
}

export function DashboardProvider({ children }: { children: ReactNode }) {
  const { data, error, mutate } = useSWR<Dataset>('/data/dataset.json', fetchDataset, {
    revalidateOnFocus: false,
    revalidateIfStale: false,
  })

  const meta = data?.meta ?? null
  const [rangeOverride, setRangeOverride] = useState<DateRange | null>(null)
  const [divisionsOverride, setDivisionsOverride] = useState<string[] | null>(null)
  const [marginThreshold, setMarginThreshold] = useState(DEFAULT_MARGIN_THRESHOLD)
  const [search, setSearch] = useState('')

  const range = useMemo<DateRange>(() => {
    if (rangeOverride) return rangeOverride
    if (!meta) return { from: '', to: '' }
    return presetRange(DEFAULT_PRESET, meta.dateMin, meta.dateMax)
  }, [meta, rangeOverride])

  const setPreset = useCallback(
    (preset: Exclude<PresetId, 'custom'>) => {
      if (!meta) return
      setRangeOverride(presetRange(preset, meta.dateMin, meta.dateMax))
    },
    [meta],
  )

  const setRange = useCallback(
    (next: DateRange) => {
      if (!meta || !next.from || !next.to) return
      const clamp = (value: string) =>
        value < meta.dateMin ? meta.dateMin : value > meta.dateMax ? meta.dateMax : value
      let from = clamp(next.from)
      let to = clamp(next.to)
      if (from > to) [from, to] = [to, from]
      setRangeOverride({ from, to })
    },
    [meta],
  )

  const toggleDivision = useCallback(
    (division: string) => {
      if (!meta) return
      setDivisionsOverride((current) => {
        const base = current ?? meta.divisions
        const next = base.includes(division)
          ? base.filter((item) => item !== division)
          : [...base, division]
        return next.length === meta.divisions.length ? null : next
      })
    },
    [meta],
  )

  const setDivisions = useCallback(
    (divisions: string[]) => {
      if (!meta) return
      const valid = meta.divisions.filter((division) => divisions.includes(division))
      setDivisionsOverride(valid.length === meta.divisions.length ? null : valid)
    },
    [meta],
  )

  const resetFilters = useCallback(() => {
    setRangeOverride(null)
    setDivisionsOverride(null)
    setMarginThreshold(DEFAULT_MARGIN_THRESHOLD)
    setSearch('')
  }, [])

  const actions = useMemo<FilterActions>(
    () => ({
      setPreset,
      setRange,
      toggleDivision,
      setDivisions,
      setMarginThreshold,
      setSearch,
      resetFilters,
    }),
    [setPreset, setRange, toggleDivision, setDivisions, resetFilters],
  )

  const filters = useMemo<ResolvedFilters | null>(() => {
    if (!meta) return null
    return {
      from: range.from,
      to: range.to,
      preset: describePreset(range.from, range.to, meta.dateMin, meta.dateMax),
      divisions: divisionsOverride ?? meta.divisions,
      marginThreshold,
      search,
    }
  }, [meta, range, divisionsOverride, marginThreshold, search])

  // Reuse previous filter results (a small LRU) so toggling back to an earlier
  // range, division set or threshold is instant instead of rescanning ~10k rows.
  const viewCache = useRef<{ data: Dataset | null; entries: Map<string, ViewModel> }>({
    data: null,
    entries: new Map(),
  })

  const view = useMemo<ViewModel | null>(() => {
    if (!data || !filters) return null
    const cache = viewCache.current
    if (cache.data !== data) {
      cache.data = data
      cache.entries.clear()
    }
    const cacheKey = [
      filters.from,
      filters.to,
      filters.divisions.join(','),
      filters.marginThreshold,
      filters.search.trim().toLowerCase(),
    ].join('|')
    const cached = cache.entries.get(cacheKey)
    if (cached) {
      cache.entries.delete(cacheKey)
      cache.entries.set(cacheKey, cached)
      return cached
    }

    const selected = new Set(filters.divisions)
    const term = filters.search.trim().toLowerCase()
    const prev = previousRange(filters.from, filters.to)

    const rows: OrderRow[] = []
    const previousRows: OrderRow[] = []
    for (const row of data.rows) {
      if (!selected.has(row.division)) continue
      if (term && !row.product.toLowerCase().includes(term)) continue
      if (row.date >= filters.from && row.date <= filters.to) rows.push(row)
      if (row.date >= prev.from && row.date <= prev.to) previousRows.push(row)
    }

    const totals = computeTotals(rows)
    const result: ViewModel = {
      rows,
      previousRows,
      previousRange: prev,
      hasPrevious: previousRows.length > 0,
      totals,
      previousTotals: previousRows.length ? computeTotals(previousRows) : null,
      products: buildProductTable(rows, filters.marginThreshold),
      monthly: computeMonthly(rows),
    }
    cache.entries.set(cacheKey, result)
    if (cache.entries.size > 10) {
      const oldest = cache.entries.keys().next().value
      if (oldest !== undefined) cache.entries.delete(oldest)
    }
    return result
  }, [data, filters])

  const value = useMemo<DashboardContextValue>(
    () => ({
      status: error ? 'error' : data && meta && filters && view ? 'ready' : 'loading',
      error: error instanceof Error ? error : null,
      retry: () => {
        void mutate()
      },
      meta,
      filters,
      actions,
      view,
    }),
    [error, data, meta, filters, view, actions, mutate],
  )

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>
}

export function useDashboard(): DashboardContextValue {
  const context = useContext(DashboardContext)
  if (!context) throw new Error('useDashboard must be used inside DashboardProvider')
  return context
}

export interface ReadyDashboard {
  meta: DatasetMeta
  filters: ResolvedFilters
  view: ViewModel
  actions: FilterActions
}

/** For page content that only mounts once the dataset has loaded. */
export function useDashboardReady(): ReadyDashboard {
  const { meta, filters, view, actions } = useDashboard()
  if (!meta || !filters || !view) {
    throw new Error('Dashboard data is not ready yet')
  }
  return { meta, filters, view, actions }
}
