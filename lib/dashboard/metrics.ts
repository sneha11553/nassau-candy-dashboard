import { eachMonth, monthDiff } from './dates'
import type {
  ActionNeeded,
  ComparisonRow,
  DateRange,
  DivisionMarginSpread,
  DivisionRow,
  FactoryRow,
  GapRow,
  GeoRow,
  MonthlyPoint,
  OrderRow,
  ParetoResult,
  ProductRow,
  Segment,
  SimulatorResult,
  SimulatorRow,
  Totals,
} from './types'

/** Threshold rules carried over from pipeline/analysis.py. */
export const REGION_RISK_PCT = 30
export const STATE_RISK_PCT = 10
export const COST_HEAVY_QUANTILE = 0.75
export const DIVISION_IMBALANCE_PCT = 10
export const PARETO_THRESHOLD = 80

export function quantile(values: number[], q: number): number {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const pos = (sorted.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

function median(values: number[]): number {
  return quantile(values, 0.5)
}

function sampleStd(values: number[]): number {
  if (values.length < 2) return 0
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length
  const variance =
    values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (values.length - 1)
  return Math.sqrt(variance)
}

export function splitMargins(value: number, sales: number): number {
  return sales > 0 ? (value / sales) * 100 : 0
}

export function computeTotals(rows: OrderRow[]): Totals {
  let revenue = 0
  let cost = 0
  let profit = 0
  let units = 0
  const products = new Set<string>()
  for (const row of rows) {
    revenue += row.sales
    cost += row.cost
    profit += row.profit
    units += row.units
    products.add(row.product)
  }
  return {
    revenue,
    cost,
    profit,
    margin: splitMargins(profit, revenue),
    units,
    orderLines: rows.length,
    productCount: products.size,
  }
}

export function computeMonthly(rows: OrderRow[]): MonthlyPoint[] {
  const buckets = new Map<string, { sales: number; profit: number; cost: number; units: number }>()
  for (const row of rows) {
    const month = row.date.slice(0, 7)
    const bucket = buckets.get(month) ?? { sales: 0, profit: 0, cost: 0, units: 0 }
    bucket.sales += row.sales
    bucket.profit += row.profit
    bucket.cost += row.cost
    bucket.units += row.units
    buckets.set(month, bucket)
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([month, bucket]) => ({
      month,
      sales: bucket.sales,
      profit: bucket.profit,
      cost: bucket.cost,
      units: bucket.units,
      margin: splitMargins(bucket.profit, bucket.sales),
    }))
}

interface ProductAccumulator {
  name: string
  division: string
  factory: string
  sales: number
  units: number
  profit: number
  cost: number
  months: Map<string, { sales: number; profit: number }>
}

/**
 * Mirrors build_product_table() in pipeline/app.py: product aggregates, margin
 * volatility, median-split segments, cost-heavy flag and the recommended action.
 */
export function buildProductTable(rows: OrderRow[], marginThreshold: number): ProductRow[] {
  const totals = computeTotals(rows)
  const groups = new Map<string, ProductAccumulator>()

  for (const row of rows) {
    let acc = groups.get(row.product)
    if (!acc) {
      acc = {
        name: row.product,
        division: row.division,
        factory: row.factory,
        sales: 0,
        units: 0,
        profit: 0,
        cost: 0,
        months: new Map(),
      }
      groups.set(row.product, acc)
    }
    acc.sales += row.sales
    acc.units += row.units
    acc.profit += row.profit
    acc.cost += row.cost
    const month = row.date.slice(0, 7)
    const bucket = acc.months.get(month) ?? { sales: 0, profit: 0 }
    bucket.sales += row.sales
    bucket.profit += row.profit
    acc.months.set(month, bucket)
  }

  const base = [...groups.values()].map((acc) => {
    const monthlyMargins = [...acc.months.values()]
      .filter((m) => m.sales > 0)
      .map((m) => (m.profit / m.sales) * 100)
    return {
      ...acc,
      margin: splitMargins(acc.profit, acc.sales),
      profitPerUnit: acc.units > 0 ? acc.profit / acc.units : 0,
      revenueShare: totals.revenue > 0 ? (acc.sales / totals.revenue) * 100 : 0,
      profitShare: totals.profit > 0 ? (acc.profit / totals.profit) * 100 : 0,
      marginVolatility: sampleStd(monthlyMargins),
      costSalesRatio: acc.sales > 0 ? acc.cost / acc.sales : 0,
    }
  })

  const profitMedian = median(base.map((p) => p.profit))
  const marginMedian = median(base.map((p) => p.margin))
  const salesMedian = median(base.map((p) => p.sales))
  const costHeavyCut = quantile(
    base.map((p) => p.costSalesRatio),
    COST_HEAVY_QUANTILE,
  )

  const products: ProductRow[] = base.map((p) => {
    const highProfit = p.profit >= profitMedian
    const highMargin = p.margin >= marginMedian
    const highSales = p.sales >= salesMedian

    let segment: Segment = 'Other'
    if (highProfit && highMargin) segment = 'High-profit/High-margin'
    else if (highSales && !highMargin) segment = 'High-sales/Low-margin'
    else if (!highSales && !highProfit) segment = 'Low-sales/Low-profit'

    const costHeavy = p.costSalesRatio >= costHeavyCut
    const costHeavyLowMargin = costHeavy && p.margin < marginMedian

    let action: ActionNeeded = 'Maintain'
    if (segment === 'Low-sales/Low-profit') action = 'Discontinuation Review'
    else if (costHeavyLowMargin) action = 'Cost Renegotiation'
    else if (segment === 'High-sales/Low-margin') action = 'Repricing'

    return {
      ...p,
      segment,
      costHeavy,
      costHeavyLowMargin,
      belowThreshold: p.margin < marginThreshold,
      action,
    }
  })

  return products.sort((a, b) => b.profit - a.profit)
}

export function divisionSummary(products: ProductRow[]): DivisionRow[] {
  const groups = new Map<
    string,
    { products: number; sales: number; profit: number; cost: number }
  >()
  for (const product of products) {
    const group = groups.get(product.division) ?? {
      products: 0,
      sales: 0,
      profit: 0,
      cost: 0,
    }
    group.products += 1
    group.sales += product.sales
    group.profit += product.profit
    group.cost += product.cost
    groups.set(product.division, group)
  }
  const totalSales = products.reduce((sum, p) => sum + p.sales, 0)
  const totalProfit = products.reduce((sum, p) => sum + p.profit, 0)

  return [...groups.entries()]
    .map(([name, group]) => {
      const revenueShare = totalSales > 0 ? (group.sales / totalSales) * 100 : 0
      const profitShare = totalProfit > 0 ? (group.profit / totalProfit) * 100 : 0
      const imbalance = Math.abs(revenueShare - profitShare)
      return {
        name,
        products: group.products,
        sales: group.sales,
        profit: group.profit,
        cost: group.cost,
        margin: splitMargins(group.profit, group.sales),
        revenueShare,
        profitShare,
        imbalance,
        imbalanceFlag: imbalance > DIVISION_IMBALANCE_PCT,
      }
    })
    .sort((a, b) => b.sales - a.sales)
}

export interface SegmentSummaryRow {
  segment: Segment
  products: number
  sales: number
  profit: number
  revenueShare: number
  profitShare: number
}

export const SEGMENT_ORDER: Segment[] = [
  'High-profit/High-margin',
  'High-sales/Low-margin',
  'Low-sales/Low-profit',
  'Other',
]

export function segmentSummary(products: ProductRow[]): SegmentSummaryRow[] {
  const totalSales = products.reduce((sum, p) => sum + p.sales, 0)
  const totalProfit = products.reduce((sum, p) => sum + p.profit, 0)
  return SEGMENT_ORDER.map((segment) => {
    const members = products.filter((p) => p.segment === segment)
    const sales = members.reduce((sum, p) => sum + p.sales, 0)
    const profit = members.reduce((sum, p) => sum + p.profit, 0)
    return {
      segment,
      products: members.length,
      sales,
      profit,
      revenueShare: totalSales > 0 ? (sales / totalSales) * 100 : 0,
      profitShare: totalProfit > 0 ? (profit / totalProfit) * 100 : 0,
    }
  }).filter((row) => row.products > 0)
}

const spreadCache = new WeakMap<OrderRow[], DivisionMarginSpread[]>()
const geographyCache = new WeakMap<
  OrderRow[],
  Partial<Record<'region' | 'state', { rows: GeoRow[]; threshold: number }>>
>()
const factoryCache = new WeakMap<OrderRow[], FactoryRow[]>()

export function divisionMarginSpread(rows: OrderRow[]): DivisionMarginSpread[] {
  const cached = spreadCache.get(rows)
  if (cached) return cached
  const groups = new Map<string, number[]>()
  for (const row of rows) {
    if (row.sales <= 0) continue
    const list = groups.get(row.division) ?? []
    list.push((row.profit / row.sales) * 100)
    groups.set(row.division, list)
  }
  const result = [...groups.entries()]
    .map(([name, margins]) => ({
      name,
      min: Math.min(...margins),
      q1: quantile(margins, 0.25),
      median: quantile(margins, 0.5),
      q3: quantile(margins, 0.75),
      max: Math.max(...margins),
      lines: margins.length,
    }))
    .sort((a, b) => b.lines - a.lines)
  spreadCache.set(rows, result)
  return result
}

export function computePareto(
  products: ProductRow[],
  metric: 'profit' | 'sales',
): ParetoResult {
  const sorted = [...products].sort((a, b) => b[metric] - a[metric])
  const total = sorted.reduce((sum, p) => sum + p[metric], 0)
  let cumulative = 0
  let needed = 0
  const points = sorted.map((product, index) => {
    const value = product[metric]
    const share = total > 0 ? (value / total) * 100 : 0
    cumulative += share
    if (!needed && cumulative >= PARETO_THRESHOLD) needed = index + 1
    return {
      rank: index + 1,
      name: product.name,
      division: product.division,
      value,
      share,
      cumulative,
      inVitalFew: false,
    }
  })
  if (!needed && points.length) needed = points.length
  for (const point of points) point.inVitalFew = point.rank <= needed
  return { points, needed, total, threshold: PARETO_THRESHOLD }
}

export function computeGeography(
  rows: OrderRow[],
  type: 'region' | 'state',
): { rows: GeoRow[]; threshold: number } {
  const cached = geographyCache.get(rows)?.[type]
  if (cached) return cached
  const threshold = type === 'region' ? REGION_RISK_PCT : STATE_RISK_PCT
  const groups = new Map<string, { sales: number; profit: number }>()
  for (const row of rows) {
    const key = type === 'region' ? row.region : row.state
    if (!key) continue
    const group = groups.get(key) ?? { sales: 0, profit: 0 }
    group.sales += row.sales
    group.profit += row.profit
    groups.set(key, group)
  }
  const totalSales = [...groups.values()].reduce((sum, g) => sum + g.sales, 0)
  const totalProfit = [...groups.values()].reduce((sum, g) => sum + g.profit, 0)
  const geoRows = [...groups.entries()]
    .map(([name, group]) => {
      const salesShare = totalSales > 0 ? (group.sales / totalSales) * 100 : 0
      const profitShare = totalProfit > 0 ? (group.profit / totalProfit) * 100 : 0
      return {
        name,
        sales: group.sales,
        profit: group.profit,
        salesShare,
        profitShare,
        flagged: salesShare > threshold || profitShare > threshold,
      }
    })
    .sort((a, b) => b.profitShare - a.profitShare || b.salesShare - a.salesShare)
  const result = { rows: geoRows, threshold }
  const entry = geographyCache.get(rows) ?? {}
  entry[type] = result
  geographyCache.set(rows, entry)
  return result
}

export function computeFactorySummary(rows: OrderRow[]): FactoryRow[] {
  const cached = factoryCache.get(rows)
  if (cached) return cached
  const groups = new Map<
    string,
    { sales: number; profit: number; products: Set<string> }
  >()
  for (const row of rows) {
    const group = groups.get(row.factory) ?? {
      sales: 0,
      profit: 0,
      products: new Set<string>(),
    }
    group.sales += row.sales
    group.profit += row.profit
    group.products.add(row.product)
    groups.set(row.factory, group)
  }
  const totalSales = [...groups.values()].reduce((sum, g) => sum + g.sales, 0)
  const totalProfit = [...groups.values()].reduce((sum, g) => sum + g.profit, 0)
  const result = [...groups.entries()]
    .map(([name, group]) => ({
      name,
      products: group.products.size,
      sales: group.sales,
      profit: group.profit,
      margin: splitMargins(group.profit, group.sales),
      salesShare: totalSales > 0 ? (group.sales / totalSales) * 100 : 0,
      profitShare: totalProfit > 0 ? (group.profit / totalProfit) * 100 : 0,
    }))
    .sort((a, b) => b.profit - a.profit)
  factoryCache.set(rows, result)
  return result
}

/**
 * Mirrors the Streamlit what-if simulator:
 *   new_sales  = sales * (1 + price) * (1 + volume)
 *   new_cost   = cost  * (1 + cost)  * (1 + volume)
 *   profit_new = new_sales - new_cost
 * applied only to the affected products.
 */
export function runSimulator(
  products: ProductRow[],
  selected: string[],
  pricePct: number,
  costPct: number,
  volumePct: number,
): SimulatorResult {
  const selectedSet = new Set(selected)
  const price = pricePct / 100
  const unitCost = costPct / 100
  const volume = volumePct / 100

  const rows: SimulatorRow[] = products.map((product) => {
    const profitNow = product.sales - product.cost
    const affected = selectedSet.has(product.name)
    const newSales = affected ? product.sales * (1 + price) * (1 + volume) : product.sales
    const newCost = affected ? product.cost * (1 + unitCost) * (1 + volume) : product.cost
    const profitAfter = newSales - newCost
    return {
      name: product.name,
      division: product.division,
      sales: product.sales,
      cost: product.cost,
      profitNow,
      newSales,
      newCost,
      profitAfter,
      change: profitAfter - profitNow,
      marginNow: splitMargins(profitNow, product.sales),
      marginAfter: splitMargins(profitAfter, newSales),
      affected,
    }
  })

  const profitNow = rows.reduce((sum, r) => sum + r.profitNow, 0)
  const profitAfter = rows.reduce((sum, r) => sum + r.profitAfter, 0)
  const revenueNow = rows.reduce((sum, r) => sum + r.sales, 0)
  const revenueAfter = rows.reduce((sum, r) => sum + r.newSales, 0)

  return {
    rows: rows.sort((a, b) => b.profitAfter - a.profitAfter),
    totals: {
      profitNow,
      profitAfter,
      marginNow: splitMargins(profitNow, revenueNow),
      marginAfter: splitMargins(profitAfter, revenueAfter),
      revenueNow,
      revenueAfter,
      change: profitAfter - profitNow,
      changePct: profitNow !== 0 ? ((profitAfter - profitNow) / Math.abs(profitNow)) * 100 : null,
    },
  }
}

/**
 * Margin gap maths from pipeline/app.py: the price rise (at constant cost) or
 * unit-cost cut (at constant price) that lifts a product to the target margin.
 */
export function computeMarginGap(
  products: ProductRow[],
  marginThreshold: number,
): GapRow[] {
  if (marginThreshold >= 100) return []
  const target = marginThreshold / 100
  return products
    .filter((p) => p.margin < marginThreshold && p.sales > 0 && p.cost > 0)
    .map((p) => ({
      name: p.name,
      division: p.division,
      margin: p.margin,
      priceRisePct: (p.cost / (1 - target) / p.sales - 1) * 100,
      costCutPct: (1 - (p.sales * (1 - target)) / p.cost) * 100,
    }))
    .sort((a, b) => a.margin - b.margin)
}

export function needsAttention(products: ProductRow[]): ProductRow[] {
  return products
    .filter(
      (p) => p.belowThreshold || p.costHeavyLowMargin || p.action !== 'Maintain',
    )
    .sort((a, b) => a.margin - b.margin)
}

/**
 * Aligns the months of the selected range with the months of the immediately
 * preceding period so the two windows can be compared side by side.
 */
export function computeComparison(
  rows: OrderRow[],
  previousRows: OrderRow[],
  range: DateRange,
  prev: DateRange,
): { months: ComparisonRow[]; hasPrevious: boolean } {
  const currentMonths = eachMonth(range.from, range.to)
  const previousMonths = eachMonth(prev.from, prev.to)
  const current = new Map(computeMonthly(rows).map((m) => [m.month, m]))
  const previous = new Map(computeMonthly(previousRows).map((m) => [m.month, m]))

  const months: ComparisonRow[] = currentMonths.map((month, index) => {
    const now = current.get(month)
    const prevMonth = previousMonths[index] ?? null
    const before = prevMonth ? previous.get(prevMonth) : undefined
    return {
      month,
      label: month,
      currentSales: now?.sales ?? 0,
      currentProfit: now?.profit ?? 0,
      currentMargin: now?.margin ?? 0,
      previousSales: before ? before.sales : null,
      previousProfit: before ? before.profit : null,
      previousMargin: before ? before.margin : null,
      previousMonth: before ? prevMonth : null,
    }
  })

  return { months, hasPrevious: previousRows.length > 0 }
}

export function relativeChange(current: number, previous: number): number | null {
  if (!Number.isFinite(previous) || previous === 0) return null
  return ((current - previous) / Math.abs(previous)) * 100
}

export function periodLengthMonths(range: DateRange): number {
  return monthDiff(range.from, range.to) + 1
}
