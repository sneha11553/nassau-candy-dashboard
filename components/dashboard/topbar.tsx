'use client'

import { usePathname } from 'next/navigation'
import { Download, Menu } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useDashboard } from './dashboard-provider'
import { FilterBar } from './filter-controls'
import { buildProductMetricsCsv, downloadCsv } from '@/lib/dashboard/export'
import {
  formatDateRange,
  formatFileDate,
  formatNumber,
} from '@/lib/dashboard/format'
import { findNavItem } from '@/lib/dashboard/nav'

export function Topbar({ onOpenNav }: { onOpenNav: () => void }) {
  const pathname = usePathname()
  const nav = findNavItem(pathname)
  const { status, meta, filters, view } = useDashboard()
  const isSettings = pathname.startsWith('/settings')
  const isDataQuality = pathname.startsWith('/data-quality')
  const showViewControls = !isSettings && !isDataQuality
  const ready = status === 'ready' && Boolean(meta && filters && view)

  const handleExport = () => {
    if (!filters || !view) return
    const csv = buildProductMetricsCsv(view.products)
    downloadCsv(
      `nassau-candy-profitability_${formatFileDate(filters.from)}-${formatFileDate(filters.to)}.csv`,
      csv,
    )
    toast.success('Report exported', {
      description: `${view.products.length} products · ${formatDateRange(filters.from, filters.to)}`,
    })
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-3 px-4 pt-3.5 pb-3.5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 items-start gap-2.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onOpenNav}
              aria-label="Open navigation"
              className="mt-0.5 -ml-2 size-8 shrink-0 lg:hidden"
            >
              <Menu className="size-4" aria-hidden="true" />
            </Button>
            <div className="min-w-0">
              <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.02em] text-foreground">
                {nav.title}
              </h1>
              {isSettings ? null : isDataQuality ? (
                <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">
                  Cleaning pipeline report · full dataset
                </p>
              ) : ready && filters && view ? (
                <p className="tnum mt-0.5 text-[13px] leading-5 text-muted-foreground">
                  {formatDateRange(filters.from, filters.to)}
                  <span aria-hidden="true"> · </span>
                  {formatNumber(view.totals.orderLines)} order lines
                  <span aria-hidden="true"> · </span>
                  {view.totals.productCount} {view.totals.productCount === 1 ? 'product' : 'products'}
                </p>
              ) : (
                <Skeleton className="mt-1.5 h-4 w-56" />
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {showViewControls && (
              <Button
                type="button"
                onClick={handleExport}
                disabled={!ready}
                className="h-8 gap-1.5 px-3 text-[13px]"
              >
                <Download className="size-3.5" aria-hidden="true" />
                Export report
              </Button>
            )}
          </div>
        </div>

        {showViewControls && pathname !== '/' && <FilterBar />}
      </div>
    </header>
  )
}
