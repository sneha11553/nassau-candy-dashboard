'use client'

import { useState, type ReactNode } from 'react'
import {
  CalendarDays,
  Check,
  ChevronDown,
  Layers,
  Percent,
  RotateCcw,
  Search,
  X,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { Slider } from '@/components/ui/slider'
import { Skeleton } from '@/components/ui/skeleton'
import { DEFAULT_MARGIN_THRESHOLD, useDashboard, useDashboardReady } from './dashboard-provider'
import { PRESETS, presetRange } from '@/lib/dashboard/dates'
import { formatDateRange, formatFullDate, formatNumber } from '@/lib/dashboard/format'
import { cn } from '@/lib/utils'

const triggerClass =
  'inline-flex h-8 max-w-full shrink-0 items-center gap-2 rounded-lg border border-border bg-card px-2.5 text-[13px] leading-5 font-medium whitespace-nowrap text-foreground transition-colors hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none data-popup-open:bg-muted'

const railTriggerClass = 'h-9 w-full justify-between gap-1.5 px-2'

const dateInputClass =
  'tnum h-8 w-full rounded-md border border-input bg-card px-2 text-[12.5px] text-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none'

function DateRangeFilter({ fullWidth = false }: { fullWidth?: boolean }) {
  const { meta, filters, actions } = useDashboardReady()
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(triggerClass, fullWidth && railTriggerClass)}
        aria-label="Reporting period"
      >
        <CalendarDays className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="tnum truncate">{formatDateRange(filters.from, filters.to)}</span>
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[312px] gap-0 p-2">
        <div className="label-caps px-2 pt-1.5 pb-2">Reporting period</div>
        <div className="flex flex-col gap-0.5">
          {PRESETS.map((preset) => {
            const range = presetRange(preset.id, meta.dateMin, meta.dateMax)
            const active = filters.preset === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  actions.setPreset(preset.id)
                  setOpen(false)
                }}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-md px-2 py-1.5 text-left text-[13px] leading-5 transition-colors focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none',
                  active
                    ? 'bg-brand-tint font-medium text-brand'
                    : 'text-foreground hover:bg-muted',
                )}
              >
                <span>{preset.label}</span>
                <span className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      'tnum text-[11.5px]',
                      active ? 'text-brand/80' : 'text-muted-foreground',
                    )}
                  >
                    {formatDateRange(range.from, range.to)}
                  </span>
                  {active && <Check className="size-3.5" aria-hidden="true" />}
                </span>
              </button>
            )
          })}
        </div>
        <Separator className="my-2" />
        <div className="label-caps px-2 pb-1.5">Custom range</div>
        <div className="grid grid-cols-2 gap-2 px-1">
          <label className="flex flex-col gap-1">
            <span className="px-0.5 text-[11px] text-muted-foreground">Start date</span>
            <input
              type="date"
              min={meta.dateMin}
              max={meta.dateMax}
              value={filters.from}
              onChange={(event) => {
                if (event.target.value) {
                  actions.setRange({ from: event.target.value, to: filters.to })
                }
              }}
              className={dateInputClass}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="px-0.5 text-[11px] text-muted-foreground">End date</span>
            <input
              type="date"
              min={meta.dateMin}
              max={meta.dateMax}
              value={filters.to}
              onChange={(event) => {
                if (event.target.value) {
                  actions.setRange({ from: filters.from, to: event.target.value })
                }
              }}
              className={dateInputClass}
            />
          </label>
        </div>
        <p className="px-2 pt-2.5 text-[11px] leading-4 text-muted-foreground">
          Orders are available from {formatFullDate(meta.dateMin)} to {formatFullDate(meta.dateMax)}.
        </p>
      </PopoverContent>
    </Popover>
  )
}

function DivisionFilter({ fullWidth = false }: { fullWidth?: boolean }) {
  const { meta, filters, actions } = useDashboardReady()
  const total = meta.divisions.length
  const selectedCount = filters.divisions.length
  const label =
    selectedCount === total
      ? 'All divisions'
      : selectedCount === 0
        ? 'No divisions'
        : selectedCount === 1
          ? filters.divisions[0]
          : `${selectedCount} divisions`

  return (
    <Popover>
      <PopoverTrigger
        className={cn(triggerClass, fullWidth && railTriggerClass)}
        aria-label="Division filter"
      >
        <Layers className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="truncate">{label}</span>
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[232px] gap-0 p-2">
        <div className="label-caps px-2 pt-1.5 pb-2">Divisions</div>
        <div className="flex flex-col gap-0.5">
          {meta.divisions.map((division) => {
            const checked = filters.divisions.includes(division)
            return (
              <button
                key={division}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => actions.toggleDivision(division)}
                className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] leading-5 text-foreground transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none"
              >
                <span
                  className={cn(
                    'grid size-4 shrink-0 place-items-center rounded-[4px] border transition-colors',
                    checked
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-input bg-card',
                  )}
                  aria-hidden="true"
                >
                  {checked && <Check className="size-3" strokeWidth={3} />}
                </span>
                {division}
              </button>
            )
          })}
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-border px-2 pt-2">
          <button
            type="button"
            onClick={() => actions.setDivisions(meta.divisions)}
            className="text-[12px] font-medium text-brand hover:underline"
          >
            Select all
          </button>
          <button
            type="button"
            onClick={() => actions.setDivisions([])}
            className="text-[12px] font-medium text-muted-foreground hover:text-foreground"
          >
            Clear
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

function ThresholdFilter({ fullWidth = false }: { fullWidth?: boolean }) {
  const { filters, actions } = useDashboardReady()

  return (
    <Popover>
      <PopoverTrigger
        className={cn(triggerClass, fullWidth && railTriggerClass)}
        aria-label="Margin threshold"
      >
        <Percent className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="tnum truncate">
          {fullWidth
            ? `${filters.marginThreshold}%`
            : `Margin threshold ${filters.marginThreshold}%`}
        </span>
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[284px] gap-0 p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-medium text-foreground">Flag products below</span>
          <span className="tnum rounded-md bg-brand-tint px-2 py-0.5 text-[13px] font-semibold text-brand">
            {filters.marginThreshold}%
          </span>
        </div>
        <div className="mt-4 px-1">
          <Slider
            aria-label="Margin threshold"
            value={[filters.marginThreshold]}
            min={0}
            max={100}
            step={1}
            onValueChange={(value) =>
              actions.setMarginThreshold(Number(Array.isArray(value) ? value[0] : value))
            }
          />
        </div>
        <div className="tnum mt-2 flex items-center justify-between px-1 text-[11px] text-muted-foreground">
          <span>0%</span>
          <span>100%</span>
        </div>
      </PopoverContent>
    </Popover>
  )
}

function ProductSearch({ fullWidth = false }: { fullWidth?: boolean }) {
  const { filters, actions } = useDashboardReady()

  return (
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
        aria-label="Search products"
        className={cn(
          'h-8 border-border bg-card pr-7 pl-8 text-[13px] shadow-none [&::-webkit-search-cancel-button]:hidden',
          fullWidth ? 'h-9 w-full' : 'w-[196px]',
        )}
      />
      {filters.search && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => actions.setSearch('')}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

function FilterBarSkeleton() {
  return (
    <div className="flex flex-wrap items-center gap-2" aria-hidden="true">
      <Skeleton className="h-8 w-[196px] rounded-lg" />
      <Skeleton className="h-8 w-[124px] rounded-lg" />
      <Skeleton className="h-8 w-[176px] rounded-lg" />
      <div className="ml-auto">
        <Skeleton className="h-8 w-[196px] rounded-lg" />
      </div>
    </div>
  )
}

export function FilterBar() {
  const { status, meta, filters, actions } = useDashboard()

  if (status !== 'ready' || !meta || !filters) return <FilterBarSkeleton />

  const dirty =
    filters.preset !== '12m' ||
    filters.divisions.length !== meta.divisions.length ||
    filters.marginThreshold !== DEFAULT_MARGIN_THRESHOLD ||
    filters.search.length > 0

  return (
    <div className="flex flex-wrap items-center gap-2">
      <DateRangeFilter />
      <DivisionFilter />
      <ThresholdFilter />
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        <ProductSearch />
        {dirty && (
          <button
            type="button"
            onClick={actions.resetFilters}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>
    </div>
  )
}

function FilterField({
  label,
  className,
  children,
}: {
  label: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <span className="px-0.5 text-[11px] leading-4 font-medium text-muted-foreground">
        {label}
      </span>
      {children}
    </div>
  )
}

function FilterPanelSkeleton({ className }: { className?: string }) {
  return (
    <section
      aria-label="Dashboard filters"
      aria-hidden="true"
      className={cn('panel flex min-w-0 flex-col gap-3 p-4', className)}
    >
      <Skeleton className="h-3.5 w-14" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-1">
        {[0, 1, 2, 3].map((slot) => (
          <div key={slot} className="flex flex-col gap-1.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
        ))}
      </div>
    </section>
  )
}

/** Compact filter column: a horizontal strip below xl, a left rail at xl and up. */
export function FilterPanel({ className }: { className?: string }) {
  const { status, meta, filters, actions } = useDashboard()

  if (status !== 'ready' || !meta || !filters) {
    return <FilterPanelSkeleton className={className} />
  }

  const dirty =
    filters.preset !== '12m' ||
    filters.divisions.length !== meta.divisions.length ||
    filters.marginThreshold !== DEFAULT_MARGIN_THRESHOLD ||
    filters.search.length > 0

  return (
    <section
      aria-label="Dashboard filters"
      className={cn('panel flex min-w-0 flex-col gap-3 p-4', className)}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="label-caps">Filters</span>
        {dirty && (
          <button
            type="button"
            onClick={actions.resetFilters}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11.5px] leading-4 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none"
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 items-start gap-x-3 gap-y-3 md:grid-cols-1">
        <FilterField label="Reporting period" className="col-span-2 md:col-span-1">
          <DateRangeFilter fullWidth />
        </FilterField>
        <FilterField label="Divisions">
          <DivisionFilter fullWidth />
        </FilterField>
        <FilterField label="Margin threshold">
          <ThresholdFilter fullWidth />
        </FilterField>
        <FilterField label="Product search" className="col-span-2 md:col-span-1">
          <ProductSearch fullWidth />
        </FilterField>
      </div>

      <p className="tnum border-t border-border pt-3 text-[11.5px] leading-4 text-muted-foreground">
        {formatNumber(meta.rowCount)} order lines · {meta.products.length} products
      </p>
    </section>
  )
}
