'use client'

import { ChevronDown, X } from 'lucide-react'
import { ActionBadge, StatusBadge } from '../ui/status-badge'
import { ProductArt } from '../ui/product-art'
import {
  formatCurrency,
  formatPercent,
} from '@/lib/dashboard/format'
import type { ProductRow } from '@/lib/dashboard/types'
import { cn } from '@/lib/utils'

export function ProductPicker({
  products,
  value,
  onChange,
  label = 'Inspect product',
  className,
}: {
  products: ProductRow[]
  value: string
  onChange: (name: string) => void
  label?: string
  className?: string
}) {
  return (
    <label className={cn('flex min-w-0 items-center gap-2', className)}>
      <span className="shrink-0 text-[11.5px] leading-4 font-medium text-muted-foreground">
        {label}
      </span>
      <span className="relative min-w-0 flex-1">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-8 w-full appearance-none rounded-lg border border-border bg-card pr-7 pl-2.5 text-[12.5px] leading-5 font-medium text-foreground transition-colors hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none"
        >
          {products.map((product) => (
            <option key={product.name} value={product.name}>
              {product.name}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
      </span>
    </label>
  )
}

const METRICS = [
  { key: 'sales', label: 'Revenue', format: 'currency' },
  { key: 'cost', label: 'Total cost', format: 'currency' },
  { key: 'profit', label: 'Gross profit', format: 'currency' },
  { key: 'margin', label: 'Gross margin', format: 'percent' },
  { key: 'profitPerUnit', label: 'Profit per unit', format: 'cents' },
  { key: 'profitShare', label: 'Profit share', format: 'percent' },
] as const

export function productMetricValue(
  product: ProductRow,
  key: (typeof METRICS)[number]['key'],
): string {
  switch (key) {
    case 'sales':
      return formatCurrency(product.sales)
    case 'cost':
      return formatCurrency(product.cost)
    case 'profit':
      return formatCurrency(product.profit)
    case 'margin':
      return formatPercent(product.margin)
    case 'profitPerUnit':
      return formatCurrency(product.profitPerUnit, { cents: true })
    case 'profitShare':
      return formatPercent(product.profitShare)
  }
}

export function SceneDetailCard({
  product,
  threshold,
  onClose,
}: {
  product: ProductRow
  threshold: number
  onClose?: () => void
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-panel">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-card p-1">
            <ProductArt product={product} sizes="48px" />
          </span>
          <div className="min-w-0">
            <div className="font-display text-[14px] leading-5 font-semibold text-foreground">
              {product.name}
            </div>
            <div className="mt-0.5 text-[11.5px] leading-4 text-muted-foreground">
              {product.division}
              <span aria-hidden="true"> · </span>
              {product.factory}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {product.belowThreshold && (
            <StatusBadge tone="negative">Below {threshold}% threshold</StatusBadge>
          )}
          <ActionBadge action={product.action} />
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Clear product selection"
              className="grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-border pt-3 sm:grid-cols-3 lg:grid-cols-6">
        {METRICS.map((metric) => (
          <div key={metric.key} className="min-w-0">
            <dt className="truncate text-[10.5px] leading-4 font-medium tracking-[0.03em] text-muted-foreground uppercase">
              {metric.label}
            </dt>
            <dd
              className={cn(
                'tnum mt-0.5 text-[14px] leading-5 font-semibold text-foreground',
                metric.key === 'margin' && product.belowThreshold && 'text-negative',
              )}
            >
              {productMetricValue(product, metric.key)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
