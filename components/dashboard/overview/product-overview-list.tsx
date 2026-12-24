'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Segmented } from '../ui/segmented'
import { EmptyState } from '../ui/empty-state'
import { shortProductName, formatCompactCurrency, formatPercent } from '@/lib/dashboard/format'
import type { ProductRow } from '@/lib/dashboard/types'
import { cn } from '@/lib/utils'

type SortKey = 'profit' | 'margin'

export function ProductOverviewList({ products }: { products: ProductRow[] }) {
  const [sortKey, setSortKey] = useState<SortKey>('profit')

  const rows = useMemo(
    () => [...products].sort((a, b) => b[sortKey] - a[sortKey]).slice(0, 6),
    [products, sortKey],
  )

  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex justify-end">
        <Segmented
          ariaLabel="Rank products by"
          value={sortKey}
          onChange={setSortKey}
          options={[
            { value: 'profit', label: 'Profit' },
            { value: 'margin', label: 'Margin' },
          ]}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No products in this view" className="min-h-[200px]" />
      ) : (
        <ol className="flex flex-1 flex-col justify-between gap-3">
          {rows.map((product, index) => (
            <li key={product.name} className="flex items-center gap-2.5">
              <span className="tnum w-3.5 shrink-0 text-[11px] text-muted-foreground">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span
                    className="truncate text-[12.5px] leading-5 font-medium text-foreground"
                    title={product.name}
                  >
                    {shortProductName(product.name)}
                  </span>
                  <span className="tnum shrink-0 text-[12.5px] leading-5 font-medium text-foreground">
                    {sortKey === 'profit'
                      ? formatCompactCurrency(product.profit)
                      : formatPercent(product.margin)}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        'h-full rounded-full',
                        product.belowThreshold ? 'bg-negative' : 'bg-primary',
                      )}
                      style={{ width: `${Math.max(2, Math.min(100, product.margin))}%` }}
                    />
                  </div>
                  <span className="tnum w-[76px] shrink-0 text-right text-[11px] leading-4 text-muted-foreground">
                    {sortKey === 'profit'
                      ? `${formatPercent(product.margin)} margin`
                      : formatCompactCurrency(product.profit)}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      <Link
        href="/products"
        className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-brand hover:underline"
      >
        View all {products.length} products
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </div>
  )
}
