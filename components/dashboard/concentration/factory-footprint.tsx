import { formatCurrency, formatNumber, formatPercent } from '@/lib/dashboard/format'
import {
  FACTORY_STATUS_LABELS,
  FACTORY_STATUS_TONES,
  factoryStatusForName,
  isUnassignedFactory,
  summarizeFactoryMapping,
  type DataQualityReport,
} from '@/lib/dashboard/quality'
import type { FactoryRow, ProductMeta } from '@/lib/dashboard/types'
import { StatusBadge } from '../ui/status-badge'

function sourceReference(factoryName: string): string {
  return isUnassignedFactory(factoryName)
    ? 'Source: no PRODUCT_FACTORY entry'
    : 'Source: pipeline/cleaning.py · PRODUCT_FACTORY'
}

function MappingSummary({
  products,
  report,
}: {
  products: ProductMeta[]
  report: DataQualityReport | null
}) {
  const summary = summarizeFactoryMapping(products, report)
  const statuses = [
    {
      key: 'verified',
      tone: FACTORY_STATUS_TONES.verified,
      label: FACTORY_STATUS_LABELS.verified,
      value: summary.verified,
      note: summary.mappingVerified
        ? 'Recorded as verified in the pipeline report'
        : 'No external verification source on file',
    },
    {
      key: 'unverified',
      tone: FACTORY_STATUS_TONES.unverified,
      label: FACTORY_STATUS_LABELS.unverified,
      value: summary.unverified,
      note: summary.mappingVerified
        ? 'No unverified mappings reported'
        : 'Manually assumed in PRODUCT_FACTORY',
    },
    {
      key: 'missing',
      tone: FACTORY_STATUS_TONES.missing,
      label: FACTORY_STATUS_LABELS.missing,
      value: summary.missing,
      note:
        summary.unmatchedProductRows != null
          ? `${formatNumber(summary.unmatchedProductRows)} order lines unmatched`
          : summary.missing > 0
            ? 'No factory mapping entry'
            : 'All products mapped',
    },
  ] as const

  const notes: string[] = []
  if (summary.mappedOrderLines != null) {
    notes.push(`${formatNumber(summary.mappedOrderLines)} order lines with factory mapping`)
  }
  if (summary.factoriesWithCoords != null) {
    notes.push(`${formatNumber(summary.factoriesWithCoords)} factories with coordinates`)
  }
  notes.push('Source: pipeline/cleaning.py · PRODUCT_FACTORY, FACTORY_COORDS')

  return (
    <div className="mb-4 rounded-lg border border-border bg-muted/35 px-3.5 py-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {statuses.map((status) => (
          <div key={status.key} className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
              <span className="tnum text-[18px] leading-6 font-semibold tracking-[-0.02em] text-foreground">
                {formatNumber(status.value)}
              </span>
              <span className="text-[11px] leading-4 text-muted-foreground">products</span>
            </div>
            <span className="text-[11px] leading-4 text-muted-foreground">{status.note}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border/70 pt-2.5 text-[11px] leading-4 text-muted-foreground">
        {notes.map((note, index) => (
          <span key={note} className="inline-flex items-center gap-2">
            {index > 0 && <span aria-hidden="true">·</span>}
            <span className={index === 0 ? 'tnum' : undefined}>{note}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

export function FactoryFootprint({
  factories,
  report,
  products,
}: {
  factories: FactoryRow[]
  report: DataQualityReport | null
  products: ProductMeta[]
}) {
  return (
    <div>
      <MappingSummary products={products} report={report} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {factories.map((factory) => {
          const status = factoryStatusForName(factory.name, report)
          return (
            <div
              key={factory.name}
              className="flex flex-col rounded-lg border border-border bg-background/60 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[12.5px] leading-5 font-medium text-foreground">
                  {factory.name}
                </span>
                <StatusBadge tone={FACTORY_STATUS_TONES[status]}>
                  {FACTORY_STATUS_LABELS[status]}
                </StatusBadge>
              </div>
              <span className="mt-0.5 text-[11.5px] leading-4 text-muted-foreground">
                {factory.products} {factory.products === 1 ? 'product' : 'products'}
              </span>

              <span className="tnum mt-3 block text-[22px] leading-7 font-semibold tracking-[-0.02em] text-foreground">
                {formatPercent(factory.profitShare)}
              </span>
              <span className="block text-[11px] leading-4 text-muted-foreground">
                share of gross profit
              </span>

              <span className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-muted">
                <span
                  className="block h-full rounded-full bg-primary"
                  style={{ width: `${Math.max(2, Math.min(100, factory.profitShare))}%` }}
                />
              </span>

              <span className="tnum mt-3 flex flex-col gap-1 border-t border-border pt-2.5 text-[11.5px] leading-4 text-muted-foreground">
                <span className="flex justify-between gap-2">
                  <span>Revenue share</span>
                  <span className="font-medium text-foreground">
                    {formatPercent(factory.salesShare)}
                  </span>
                </span>
                <span className="flex justify-between gap-2">
                  <span>Gross margin</span>
                  <span className="font-medium text-foreground">
                    {formatPercent(factory.margin)}
                  </span>
                </span>
                <span className="flex justify-between gap-2">
                  <span>Gross profit</span>
                  <span className="font-medium text-foreground">
                    {formatCurrency(factory.profit)}
                  </span>
                </span>
              </span>

              <span className="mt-2.5 block border-t border-border/70 pt-2 text-[10.5px] leading-4 text-muted-foreground">
                {sourceReference(factory.name)}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
