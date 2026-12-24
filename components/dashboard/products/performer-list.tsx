'use client'

import { ActionBadge } from '../ui/status-badge'
import { ProductArt } from '../ui/product-art'
import { formatCurrency, formatPercent } from '@/lib/dashboard/format'
import type { ProductRow } from '@/lib/dashboard/types'
import { cn } from '@/lib/utils'

export function PerformerList({
  products,
  metric,
}: {
  products: ProductRow[]
  metric: 'profit' | 'margin'
}) {
  return (
    <ol className="flex flex-col">
      {products.map((product, index) => (
        <li
          key={product.name}
          className="flex items-center gap-3 border-t border-border/70 py-2.5 first:border-t-0 first:pt-0.5 last:pb-0.5"
        >
          <span
            className={cn(
              'tnum grid size-6 shrink-0 place-items-center rounded-md text-[11px] font-semibold',
              metric === 'profit'
                ? 'bg-brand-tint text-brand'
                : 'bg-negative/10 text-negative',
            )}
          >
            {index + 1}
          </span>
          <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-card p-0.5">
            <ProductArt product={product} sizes="36px" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12.5px] leading-5 font-medium text-foreground">
              {product.name}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] leading-4 text-muted-foreground">
              <span>{product.division}</span>
              <span aria-hidden="true">·</span>
              <span className="tnum">
                {metric === 'profit'
                  ? `${formatPercent(product.margin)} margin`
                  : `${formatCurrency(product.profit)} profit`}
              </span>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="tnum text-[13px] leading-5 font-semibold text-foreground">
              {metric === 'profit'
                ? formatCurrency(product.profit)
                : formatPercent(product.margin)}
            </span>
            {metric === 'margin' && product.action !== 'Maintain' ? (
              <ActionBadge action={product.action} />
            ) : (
              <span className="tnum text-[11px] leading-4 text-muted-foreground">
                {formatPercent(product.profitShare)} of profit
              </span>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}
