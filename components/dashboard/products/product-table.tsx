'use client'

import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronsUpDown, Download, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDashboardReady } from '../dashboard-provider'
import { Panel } from '../ui/panel'
import { ActionBadge } from '../ui/status-badge'
import { ProductArt } from '../ui/product-art'
import { buildProductMetricsCsv, downloadCsv } from '@/lib/dashboard/export'
import {
  formatCurrency,
  formatFileDate,
  formatNumber,
  formatPercent,
} from '@/lib/dashboard/format'
import type { ProductRow } from '@/lib/dashboard/types'
import { cn } from '@/lib/utils'

type SortKey =
  | 'name'
  | 'sales'
  | 'cost'
  | 'profit'
  | 'margin'
  | 'profitPerUnit'
  | 'revenueShare'
  | 'profitShare'

interface Column {
  key: SortKey | 'action'
  label: string
  align?: 'left' | 'right'
  sortable?: boolean
  className?: string
}

const COLUMNS: Column[] = [
  { key: 'name', label: 'Product' },
  { key: 'sales', label: 'Revenue', align: 'right' },
  { key: 'cost', label: 'Cost', align: 'right' },
  { key: 'profit', label: 'Gross profit', align: 'right' },
  { key: 'margin', label: 'Margin', align: 'right' },
  { key: 'profitPerUnit', label: 'Profit / unit', align: 'right', className: 'hidden xl:table-cell' },
  { key: 'revenueShare', label: 'Revenue share', align: 'right', className: 'hidden lg:table-cell' },
  { key: 'profitShare', label: 'Profit share', align: 'right', className: 'hidden lg:table-cell' },
  { key: 'action', label: 'Action needed', sortable: false },
]

function compareProducts(a: ProductRow, b: ProductRow, key: SortKey): number {
  const left = a[key]
  const right = b[key]
  if (typeof left === 'string' && typeof right === 'string') {
    return left.localeCompare(right)
  }
  return Number(left) - Number(right)
}

export function ProductTable({ products }: { products: ProductRow[] }) {
  const { filters, actions } = useDashboardReady()
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({
    key: 'profit',
    dir: 'desc',
  })

  const sorted = useMemo(() => {
    const direction = sort.dir === 'asc' ? 1 : -1
    return [...products].sort(
      (a, b) => compareProducts(a, b, sort.key) * direction,
    )
  }, [products, sort])

  const toggleSort = (key: SortKey) => {
    setSort((current) =>
      current.key === key
        ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: key === 'name' ? 'asc' : 'desc' },
    )
  }

  const handleDownload = () => {
    downloadCsv(
      `nassau-candy-product-metrics_${formatFileDate(filters.from)}-${formatFileDate(filters.to)}.csv`,
      buildProductMetricsCsv(products),
    )
    toast.success('Product metrics downloaded', {
      description: `${products.length} products in the current view`,
    })
  }

  return (
    <Panel
      title="Product rankings"
      action={
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={filters.search}
              onChange={(event) => actions.setSearch(event.target.value)}
              placeholder="Search products"
              aria-label="Search products in the rankings table"
              className="h-8 w-[196px] border-border bg-card pr-7 pl-8 text-[13px] shadow-none [&::-webkit-search-cancel-button]:hidden"
            />
            {filters.search && (
              <button
                type="button"
                aria-label="Clear product search"
                onClick={() => actions.setSearch('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownload}
            className="h-8 gap-1.5 border-border bg-card px-2.5 text-[12.5px]"
          >
            <Download className="size-3.5" aria-hidden="true" />
            Download CSV
          </Button>
        </div>
      }
      bodyClassName="px-0 pb-0"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            {sorted.length} {sorted.length === 1 ? 'product' : 'products'} shown
          </span>
          <span>
            Sorted by{' '}
            {COLUMNS.find((column) => column.key === sort.key)?.label ?? sort.key}{' '}
            ({sort.dir === 'asc' ? 'ascending' : 'descending'})
          </span>
        </div>
      }
    >
      <Table>
        <TableHeader>
          <TableRow className="border-border hover:bg-transparent">
            {COLUMNS.map((column) => {
              const isSorted = column.sortable !== false && sort.key === column.key
              const alignRight = column.align === 'right'
              return (
                <TableHead
                  key={column.key}
                  scope="col"
                  aria-sort={
                    column.sortable === false
                      ? undefined
                      : isSorted
                        ? sort.dir === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : 'none'
                  }
                  className={cn(
                    'h-9 text-[11.5px] font-medium tracking-[0.03em] whitespace-nowrap text-muted-foreground uppercase',
                    alignRight && 'text-right',
                    column.className,
                  )}
                >
                  {column.sortable === false ? (
                    column.label
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleSort(column.key as SortKey)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-sm transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none',
                        alignRight && 'flex-row-reverse',
                        isSorted && 'text-foreground',
                      )}
                    >
                      {column.label}
                      {isSorted ? (
                        sort.dir === 'asc' ? (
                          <ArrowUp className="size-3" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="size-3" aria-hidden="true" />
                        )
                      ) : (
                        <ChevronsUpDown className="size-3 opacity-50" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((product) => (
            <TableRow
              key={product.name}
              className={cn(
                'border-border/80 hover:bg-muted/60',
                product.belowThreshold && 'bg-negative/[0.035] hover:bg-negative/[0.06]',
              )}
            >
              <TableCell className="py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-card p-0.5">
                    <ProductArt product={product} sizes="36px" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[12.5px] leading-5 font-medium whitespace-nowrap text-foreground">
                        {product.name}
                      </span>
                      {product.belowThreshold && (
                        <span className="rounded-md bg-negative/10 px-1.5 py-0.5 text-[10.5px] leading-4 font-medium text-negative">
                          Below threshold
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11.5px] leading-4 text-muted-foreground">
                      {product.division}
                      <span aria-hidden="true"> · </span>
                      {product.factory}
                    </div>
                  </div>
                </div>
              </TableCell>
              <TableCell className="tnum py-2.5 text-right text-[12.5px] whitespace-nowrap text-foreground">
                {formatCurrency(product.sales)}
              </TableCell>
              <TableCell className="tnum py-2.5 text-right text-[12.5px] whitespace-nowrap text-muted-foreground">
                {formatCurrency(product.cost)}
              </TableCell>
              <TableCell className="tnum py-2.5 text-right text-[12.5px] font-medium whitespace-nowrap text-foreground">
                {formatCurrency(product.profit)}
              </TableCell>
              <TableCell className="py-2.5">
                <div className="flex flex-col items-end gap-1">
                  <span
                    className={cn(
                      'tnum text-[12.5px] leading-5 font-medium',
                      product.belowThreshold ? 'text-negative' : 'text-foreground',
                    )}
                  >
                    {formatPercent(product.margin)}
                  </span>
                  <div className="h-1 w-16 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        'h-full rounded-full',
                        product.belowThreshold ? 'bg-negative' : 'bg-primary',
                      )}
                      style={{
                        width: `${Math.max(2, Math.min(100, product.margin))}%`,
                      }}
                    />
                  </div>
                </div>
              </TableCell>
              <TableCell className="tnum hidden py-2.5 text-right text-[12.5px] whitespace-nowrap text-foreground xl:table-cell">
                {formatCurrency(product.profitPerUnit, { cents: true })}
              </TableCell>
              <TableCell className="tnum hidden py-2.5 text-right text-[12.5px] whitespace-nowrap text-muted-foreground lg:table-cell">
                {formatPercent(product.revenueShare)}
              </TableCell>
              <TableCell className="tnum hidden py-2.5 text-right text-[12.5px] whitespace-nowrap text-muted-foreground lg:table-cell">
                {formatPercent(product.profitShare)}
              </TableCell>
              <TableCell className="py-2.5">
                <ActionBadge action={product.action} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <span className="sr-only">
        Table of {sorted.length} products with revenue, cost, gross profit, margin and
        recommended action. {formatNumber(products.filter((p) => p.belowThreshold).length)}{' '}
        products are below the margin threshold.
      </span>
    </Panel>
  )
}
