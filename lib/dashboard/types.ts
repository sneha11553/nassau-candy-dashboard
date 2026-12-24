export interface OrderRow {
  date: string
  division: string
  product: string
  factory: string
  sales: number
  units: number
  profit: number
  cost: number
  region: string
  state: string
}

export interface ProductMeta {
  name: string
  division: string
  factory: string
}

export interface DatasetMeta {
  generatedAt: string
  source: string
  rowCount: number
  dateMin: string
  dateMax: string
  divisions: string[]
  factories: string[]
  products: ProductMeta[]
}

export interface Dataset {
  meta: DatasetMeta
  rows: OrderRow[]
}

export type Segment =
  | 'High-profit/High-margin'
  | 'High-sales/Low-margin'
  | 'Low-sales/Low-profit'
  | 'Other'

export type ActionNeeded =
  | 'Maintain'
  | 'Repricing'
  | 'Cost Renegotiation'
  | 'Discontinuation Review'

export interface ProductRow {
  name: string
  division: string
  factory: string
  sales: number
  units: number
  profit: number
  cost: number
  margin: number
  profitPerUnit: number
  revenueShare: number
  profitShare: number
  marginVolatility: number
  segment: Segment
  costSalesRatio: number
  costHeavy: boolean
  costHeavyLowMargin: boolean
  belowThreshold: boolean
  action: ActionNeeded
}

export interface Totals {
  revenue: number
  cost: number
  profit: number
  margin: number
  units: number
  orderLines: number
  productCount: number
}

export interface MonthlyPoint {
  month: string
  sales: number
  profit: number
  cost: number
  units: number
  margin: number
}

export interface DivisionRow {
  name: string
  products: number
  sales: number
  profit: number
  cost: number
  margin: number
  revenueShare: number
  profitShare: number
  imbalance: number
  imbalanceFlag: boolean
}

export interface DivisionMarginSpread {
  name: string
  min: number
  q1: number
  median: number
  q3: number
  max: number
  lines: number
}

export interface ParetoPoint {
  rank: number
  name: string
  division: string
  value: number
  share: number
  cumulative: number
  inVitalFew: boolean
}

export interface ParetoResult {
  points: ParetoPoint[]
  needed: number
  total: number
  threshold: number
}

export interface GeoRow {
  name: string
  sales: number
  profit: number
  salesShare: number
  profitShare: number
  flagged: boolean
}

export interface FactoryRow {
  name: string
  products: number
  sales: number
  profit: number
  margin: number
  salesShare: number
  profitShare: number
}

export interface SimulatorRow {
  name: string
  division: string
  sales: number
  cost: number
  profitNow: number
  newSales: number
  newCost: number
  profitAfter: number
  change: number
  marginNow: number
  marginAfter: number
  affected: boolean
}

export interface SimulatorResult {
  rows: SimulatorRow[]
  totals: {
    profitNow: number
    profitAfter: number
    marginNow: number
    marginAfter: number
    revenueNow: number
    revenueAfter: number
    change: number
    changePct: number | null
  }
}

export interface GapRow {
  name: string
  division: string
  margin: number
  priceRisePct: number
  costCutPct: number
}

export interface ComparisonRow {
  month: string
  label: string
  currentSales: number
  currentProfit: number
  currentMargin: number
  previousSales: number | null
  previousProfit: number | null
  previousMargin: number | null
  previousMonth: string | null
}

export interface DateRange {
  from: string
  to: string
}
