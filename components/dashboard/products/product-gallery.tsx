'use client'

import { divisionColor } from '@/lib/dashboard/colors'
import { formatCurrency, formatPercent } from '@/lib/dashboard/format'
import type { ProductRow } from '@/lib/dashboard/types'
import { cn } from '@/lib/utils'
import { ProductArt } from '../ui/product-art'
import { Panel } from '../ui/panel'

function GalleryTile({
  product,
  threshold,
  selected,
  onSelect,
}: {
  product: ProductRow
  threshold: number
  selected: boolean
  onSelect: () => void
}) {
  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={cn(
          'group flex h-full w-full flex-col overflow-hidden rounded-xl border bg-card text-left transition-[transform,box-shadow,border-color] duration-200 ease-out focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none',
          selected
            ? 'border-brand/45 shadow-pop ring-2 ring-brand/15'
            : 'border-border hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-panel',
        )}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted/50 p-2.5">
          <ProductArt
            product={product}
            sizes="(min-width: 1280px) 240px, (min-width: 640px) 33vw, 50vw"
            className="scale-[1.06] transition-transform duration-300 ease-out group-hover:scale-[1.12]"
          />
          {selected && (
            <span className="absolute top-2 left-2 rounded-md bg-brand px-1.5 py-0.5 text-[10px] leading-4 font-semibold text-primary-foreground">
              Selected
            </span>
          )}
          {product.belowThreshold && (
            <span className="absolute top-2 right-2 rounded-md bg-card/90 px-1.5 py-0.5 text-[10px] leading-4 font-medium text-negative ring-1 ring-negative/15">
              Below {formatPercent(threshold, 0)}
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1.5 border-t border-border/70 px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[10.5px] leading-4 font-medium tracking-[0.05em] text-muted-foreground uppercase">
            <span
              className="size-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: divisionColor(product.division) }}
              aria-hidden="true"
            />
            {product.division}
          </div>
          <div className="text-[12.5px] leading-4.5 font-medium text-pretty text-foreground">
            {product.name}
          </div>
          <div className="mt-auto flex flex-col gap-0.5 pt-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
            <span
              className={cn(
                'tnum text-[13px] leading-5 font-semibold',
                product.belowThreshold ? 'text-negative' : 'text-foreground',
              )}
            >
              {formatPercent(product.margin)}
            </span>
            <span className="tnum text-[11.5px] leading-4 whitespace-nowrap text-muted-foreground">
              {formatCurrency(product.profit)} profit
            </span>
          </div>
        </div>
      </button>
    </li>
  )
}

export function ProductGallery({
  products,
  threshold,
  selectedName,
  onSelect,
}: {
  products: ProductRow[]
  threshold: number
  selectedName: string | null
  onSelect: (name: string) => void
}) {
  if (products.length === 0) return null

  return (
    <Panel
      title="Product artwork"
      description="Select a product to inspect it in the showcase."
      footer={
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2 rounded-[3px]"
              style={{ backgroundColor: 'var(--chart-1)' }}
              aria-hidden="true"
            />
            Chocolate
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2 rounded-[3px]"
              style={{ backgroundColor: 'var(--chart-5)' }}
              aria-hidden="true"
            />
            Sugar
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2 rounded-[3px]"
              style={{ backgroundColor: 'var(--chart-4)' }}
              aria-hidden="true"
            />
            Other
          </span>
        </div>
      }
    >
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {products.map((product) => (
          <GalleryTile
            key={product.name}
            product={product}
            threshold={threshold}
            selected={selectedName === product.name}
            onSelect={() => onSelect(product.name)}
          />
        ))}
      </ul>
    </Panel>
  )
}
