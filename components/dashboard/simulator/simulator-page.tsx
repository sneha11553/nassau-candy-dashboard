'use client'

import { useMemo, useState, type ReactNode } from 'react'
import {
  Check,
  ChevronDown,
  CircleAlert,
  Coins,
  RotateCcw,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Slider } from '@/components/ui/slider'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDashboardReady } from '../dashboard-provider'
import { NoDataState } from '../no-data'
import { ModelAssumptions } from './model-assumptions'
import { NowVsAfterChart, SimChangeChart } from './simulator-charts'
import { SimulatorScene } from './simulator-scene'
import { EmptyState } from '../ui/empty-state'
import { KpiCard } from '../ui/kpi-card'
import { Panel } from '../ui/panel'
import { StatusBadge } from '../ui/status-badge'
import {
  computeMarginGap,
  relativeChange,
  runSimulator,
} from '@/lib/dashboard/metrics'
import {
  formatCurrency,
  formatPercent,
  formatPoints,
  formatSignedCurrency,
  formatSignedPercent,
} from '@/lib/dashboard/format'
import type { ProductRow } from '@/lib/dashboard/types'
import { cn } from '@/lib/utils'

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
      <span
        className="size-2 rounded-[3px]"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      {label}
    </span>
  )
}

function Notice({
  tone,
  icon: Icon,
  children,
}: {
  tone: 'info' | 'warning'
  icon: LucideIcon
  children: ReactNode
}) {
  return (
    <div
      role="status"
      className={cn(
        'mt-4 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-[12.5px] leading-5 text-foreground',
        tone === 'warning'
          ? 'border-warning/30 bg-warning/[0.06]'
          : 'border-border bg-muted/60',
      )}
    >
      <Icon
        className={cn(
          'mt-0.5 size-4 shrink-0',
          tone === 'warning' ? 'text-warning' : 'text-muted-foreground',
        )}
        strokeWidth={1.9}
        aria-hidden="true"
      />
      <span>{children}</span>
    </div>
  )
}

function ProductSelector({
  products,
  excluded,
  onToggle,
  onSelectAll,
  onClear,
}: {
  products: ProductRow[]
  excluded: Set<string>
  onToggle: (name: string) => void
  onSelectAll: () => void
  onClear: () => void
}) {
  const selectedCount = products.filter((product) => !excluded.has(product.name)).length
  const allSelected = selectedCount === products.length
  const label =
    selectedCount === 0
      ? 'No products selected'
      : allSelected
        ? `All ${products.length} products`
        : `${selectedCount} of ${products.length} products`

  return (
    <Popover>
      <PopoverTrigger
        aria-label="Products affected by the scenario"
        className="inline-flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 text-[13px] leading-5 font-medium text-foreground transition-colors hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none data-popup-open:bg-muted"
      >
        <span className="truncate">{label}</span>
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[320px] max-w-[calc(100vw-2rem)] gap-0 p-2">
        <div className="label-caps px-2 pt-1.5 pb-2">Products affected</div>
        <div className="thin-scrollbar flex max-h-64 flex-col gap-0.5 overflow-y-auto">
          {products.map((product) => {
            const checked = !excluded.has(product.name)
            return (
              <button
                key={product.name}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => onToggle(product.name)}
                className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[12.5px] leading-5 text-foreground transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none"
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
                <span className="truncate">{product.name}</span>
              </button>
            )
          })}
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-border px-2 pt-2">
          <button
            type="button"
            onClick={onSelectAll}
            className="text-[12px] font-medium text-brand hover:underline"
          >
            Select all
          </button>
          <button
            type="button"
            onClick={onClear}
            className="text-[12px] font-medium text-muted-foreground hover:text-foreground"
          >
            Clear
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

function DriverSlider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12.5px] leading-5 font-medium text-foreground">{label}</span>
        <span
          className={cn(
            'tnum rounded-md px-2 py-0.5 text-[12px] leading-4 font-semibold',
            value === 0 ? 'bg-muted text-muted-foreground' : 'bg-brand-tint text-brand',
          )}
        >
          {value > 0 ? '+' : ''}
          {value}%
        </span>
      </div>
      <div className="mt-3 px-1">
        <Slider
          value={[value]}
          min={min}
          max={max}
          step={1}
          aria-label={label}
          onValueChange={(next) =>
            onChange(Number(Array.isArray(next) ? next[0] : next))
          }
        />
      </div>
      <div className="tnum mt-2 flex justify-between px-1 text-[11px] leading-4 text-muted-foreground">
        <span>{min}%</span>
        <span>{max}%</span>
      </div>
    </div>
  )
}

function ScenarioSwitch({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean
  disabled?: boolean
  onChange: (value: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2.5 rounded-lg text-[12.5px] leading-5 font-medium text-foreground transition-opacity focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span
        className={cn(
          'relative inline-flex h-4 w-7 shrink-0 items-center rounded-full border transition-colors',
          checked ? 'border-primary bg-primary' : 'border-border bg-input',
        )}
        aria-hidden="true"
      >
        <span
          className={cn(
            'size-3 rounded-full shadow-sm transition-transform duration-150',
            checked ? 'translate-x-[13px] bg-primary-foreground' : 'translate-x-0.5 bg-card',
          )}
        />
      </span>
      {label}
    </button>
  )
}

export function SimulatorPage() {
  const { filters, view } = useDashboardReady()
  const [price, setPrice] = useState(0)
  const [cost, setCost] = useState(0)
  const [volume, setVolume] = useState(0)
  const [excluded, setExcluded] = useState<Set<string>>(new Set())
  const [onlySelected, setOnlySelected] = useState(true)

  const products = view.products
  const simulation = useMemo(() => {
    const names = products
      .filter((product) => !excluded.has(product.name))
      .map((product) => product.name)
    return runSimulator(products, names, price, cost, volume)
  }, [products, excluded, price, cost, volume])

  if (view.rows.length === 0) return <NoDataState />

  const selectedCount = simulation.rows.filter((row) => row.affected).length
  const hasScenario = price !== 0 || cost !== 0 || volume !== 0
  const { totals } = simulation
  const marginDelta = totals.marginAfter - totals.marginNow
  const revenueChangePct = relativeChange(totals.revenueAfter, totals.revenueNow)
  const chartRows =
    onlySelected && selectedCount > 0
      ? simulation.rows.filter((row) => row.affected)
      : simulation.rows
  const gapRows = computeMarginGap(products, filters.marginThreshold)
  const changeTone =
    totals.change > 0.005 ? 'positive' : totals.change < -0.005 ? 'negative' : 'default'

  const toggleProduct = (name: string) => {
    setExcluded((current) => {
      const next = new Set(current)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }

  const resetScenario = () => {
    setPrice(0)
    setCost(0)
    setVolume(0)
    setExcluded(new Set())
    setOnlySelected(true)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
        <Panel
          className="border-primary/25 xl:col-span-7"
          title={
            <span className="flex flex-wrap items-center gap-2">
              Simulation controls
              <StatusBadge tone="brand">Scenario</StatusBadge>
            </span>
          }
        >
          <div className="flex flex-col gap-2">
            <span className="text-[12.5px] leading-5 font-medium text-foreground">
              Products affected
            </span>
            <ProductSelector
              products={products}
              excluded={excluded}
              onToggle={toggleProduct}
              onSelectAll={() => setExcluded(new Set())}
              onClear={() => setExcluded(new Set(products.map((product) => product.name)))}
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-3">
            <DriverSlider
              label="Price change (%)"
              value={price}
              min={-20}
              max={30}
              onChange={setPrice}
            />
            <DriverSlider
              label="Unit cost change (%)"
              value={cost}
              min={-30}
              max={30}
              onChange={setCost}
            />
            <DriverSlider
              label="Volume change (%)"
              value={volume}
              min={-30}
              max={30}
              onChange={setVolume}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5">
            <ScenarioSwitch
              label="Show only affected products in the charts"
              checked={onlySelected}
              disabled={selectedCount === 0}
              onChange={setOnlySelected}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetScenario}
              className="h-8 gap-1.5 border-border bg-card px-2.5 text-[12.5px]"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reset scenario
            </Button>
          </div>

          {selectedCount === 0 && (
            <Notice tone="warning" icon={CircleAlert}>
              No products selected
            </Notice>
          )}
        </Panel>

        <section
          aria-label="Scenario summary"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:col-span-5"
        >
        <KpiCard
          label="Gross profit today"
          value={formatCurrency(totals.profitNow)}
          icon={Coins}
          hint={`Actual result · gross margin ${formatPercent(totals.marginNow)}`}
        />
        <KpiCard
          label="Simulated gross profit"
          value={formatCurrency(totals.profitAfter)}
          icon={Sparkles}
          variant="simulated"
          badge={<StatusBadge tone="brand">Simulated</StatusBadge>}
          hint={`Gross margin ${formatPercent(totals.marginAfter)} (${formatPoints(marginDelta)})`}
        />
        <KpiCard
          label="Change in gross profit"
          value={formatSignedCurrency(totals.change)}
          icon={totals.change >= 0 ? TrendingUp : TrendingDown}
          variant="simulated"
          valueTone={changeTone}
          badge={<StatusBadge tone="brand">Simulated</StatusBadge>}
          hint={`${formatSignedPercent(totals.changePct ?? 0)} vs today's gross profit`}
        />
        <KpiCard
          label="Simulated revenue"
          value={formatCurrency(totals.revenueAfter)}
          icon={Wallet}
          variant="simulated"
          badge={<StatusBadge tone="brand">Simulated</StatusBadge>}
          hint={`${formatSignedPercent(revenueChangePct ?? 0)} vs ${formatCurrency(totals.revenueNow)} today`}
        />
        </section>
      </div>

      <ModelAssumptions />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <Panel
          className="md:col-span-7"
          title="Gross profit: today vs simulated"
          action={
            <div className="flex items-center gap-3">
              <LegendDot
                color="color-mix(in oklab, var(--chart-4) 32%, var(--card))"
                label="Today (actual)"
              />
              <LegendDot color="var(--chart-1)" label="Simulated" />
            </div>
          }
        >
          <NowVsAfterChart rows={chartRows} />
        </Panel>

        <Panel
          className="md:col-span-5"
          title="Change in gross profit by product"
          action={
            <div className="flex items-center gap-3">
              <LegendDot color="var(--chart-2)" label="Increase" />
              <LegendDot color="var(--chart-3)" label="Decrease" />
            </div>
          }
        >
          {selectedCount === 0 ? (
            <EmptyState title="No products selected" />
          ) : hasScenario ? (
            <SimChangeChart rows={chartRows} />
          ) : (
            <EmptyState title="No scenario applied yet" />
          )}
        </Panel>
      </div>

      <SimulatorScene simulation={simulation} hasScenario={hasScenario} />

      <Panel
        title={`What it takes to reach a ${filters.marginThreshold}% margin`}
        bodyClassName="px-0 pb-0"
      >
        {gapRows.length === 0 ? (
          <div className="px-5 pb-5">
            <EmptyState
              title={
                filters.marginThreshold >= 100
                  ? 'A 100% margin target cannot be reached'
                  : 'All products meet the margin threshold'
              }
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="h-9 text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                  Product
                </TableHead>
                <TableHead className="hidden h-9 text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase sm:table-cell">
                  Division
                </TableHead>
                <TableHead className="h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                  Current margin
                </TableHead>
                <TableHead className="h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                  Price rise needed
                </TableHead>
                <TableHead className="h-9 text-right text-[11.5px] font-medium tracking-[0.03em] text-muted-foreground uppercase">
                  Or cost cut needed
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {gapRows.map((row) => (
                <TableRow key={row.name} className="border-border/80 hover:bg-muted/60">
                  <TableCell className="py-2.5 text-[12.5px] leading-5 font-medium text-foreground">
                    {row.name}
                  </TableCell>
                  <TableCell className="hidden py-2.5 text-[12.5px] text-muted-foreground sm:table-cell">
                    {row.division}
                  </TableCell>
                  <TableCell className="tnum py-2.5 text-right text-[12.5px] font-medium text-negative">
                    {formatPercent(row.margin)}
                  </TableCell>
                  <TableCell className="tnum py-2.5 text-right text-[12.5px] text-foreground">
                    {formatPercent(row.priceRisePct)}
                  </TableCell>
                  <TableCell className="tnum py-2.5 text-right text-[12.5px] text-foreground">
                    {formatPercent(row.costCutPct)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
    </div>
  )
}
