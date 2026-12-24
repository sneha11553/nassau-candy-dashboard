import type { ProductRow } from './types'

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function csvCell(value: string | number): string {
  const text = typeof value === 'number' ? String(value) : value
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** Same columns and ordering as the "Download product metrics" export in app.py. */
export function buildProductMetricsCsv(products: ProductRow[]): string {
  const header = [
    'Product Name',
    'Division',
    'Factory',
    'Sales',
    'Units',
    'Gross Profit',
    'Cost',
    'Gross Margin %',
    'Profit per Unit',
    'Revenue Contribution %',
    'Profit Contribution %',
    'Margin Volatility',
    'Segment',
    'Action Needed',
    'Below Threshold',
  ]
  const lines = [...products]
    .sort((a, b) => b.profit - a.profit)
    .map((product) =>
      [
        product.name,
        product.division,
        product.factory,
        round2(product.sales),
        round2(product.units),
        round2(product.profit),
        round2(product.cost),
        round2(product.margin),
        round2(product.profitPerUnit),
        round2(product.revenueShare),
        round2(product.profitShare),
        round2(product.marginVolatility),
        product.segment,
        product.action,
        product.belowThreshold ? 'Yes' : 'No',
      ]
        .map(csvCell)
        .join(','),
    )
  return [header.join(','), ...lines].join('\n')
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
