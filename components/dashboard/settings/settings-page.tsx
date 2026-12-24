'use client'

import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { useDashboardReady } from '../dashboard-provider'
import { Panel } from '../ui/panel'
import { Segmented } from '../ui/segmented'
import { BusinessRulesMethodology } from './business-rules'
import { PRESETS, type PresetId } from '@/lib/dashboard/dates'
import {
  formatDateRange,
  formatNumber,
  formatTimestamp,
} from '@/lib/dashboard/format'

export function SettingsPage() {
  const { meta, filters, actions, view } = useDashboardReady()

  const presetValue = filters.preset === 'custom' ? '' : filters.preset
  const dirty =
    filters.preset !== '12m' ||
    filters.divisions.length !== meta.divisions.length ||
    filters.marginThreshold !== 40 ||
    filters.search.length > 0

  const facts = [
    { label: 'Order lines in file', value: formatNumber(meta.rowCount) },
    { label: 'Products', value: formatNumber(meta.products.length) },
    { label: 'Divisions', value: meta.divisions.join(', ') },
    { label: 'Factories', value: formatNumber(meta.factories.length) },
    { label: 'Period covered', value: formatDateRange(meta.dateMin, meta.dateMax) },
    { label: 'Source file', value: meta.source },
    { label: 'Last updated', value: formatTimestamp(meta.generatedAt) },
    {
      label: 'Order lines in current view',
      value: formatNumber(view.totals.orderLines),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Analysis defaults">
        <div className="flex flex-col divide-y divide-border">
          <div className="py-3 first:pt-0">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[13px] leading-5 font-medium text-foreground">
                  Margin threshold
                </div>
              </div>
              <span className="tnum rounded-md bg-brand-tint px-2 py-0.5 text-[13px] leading-5 font-semibold text-brand">
                {filters.marginThreshold}%
              </span>
            </div>
            <div className="mt-3 px-1">
              <Slider
                value={[filters.marginThreshold]}
                min={0}
                max={100}
                step={1}
                aria-label="Margin threshold"
                onValueChange={(value) =>
                  actions.setMarginThreshold(
                    Number(Array.isArray(value) ? value[0] : value),
                  )
                }
              />
            </div>
            <div className="tnum mt-1.5 flex justify-between px-1 text-[11px] leading-4 text-muted-foreground">
              <span>0%</span>
              <span>100%</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <div className="text-[13px] leading-5 font-medium text-foreground">
                Reporting period
              </div>
              <p className="tnum mt-0.5 text-xs leading-5 text-muted-foreground">
                Active: {formatDateRange(filters.from, filters.to)}
              </p>
            </div>
            <Segmented
              ariaLabel="Reporting period preset"
              value={presetValue}
              onChange={(value) => actions.setPreset(value as Exclude<PresetId, 'custom'>)}
              className="max-w-full flex-wrap"
              options={PRESETS.map((preset) => ({
                value: preset.id,
                label: preset.id === 'all' ? 'All time' : preset.label.replace('Last ', ''),
              }))}
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-3 pb-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={actions.resetFilters}
              disabled={!dirty}
              className="h-8 gap-1.5 border-border bg-card px-2.5 text-[12.5px]"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reset all filters
            </Button>
          </div>
        </div>
      </Panel>

      <Panel title="Data source">
        <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
          {facts.map((fact) => (
            <div key={fact.label} className="min-w-0">
              <dt className="text-[11px] leading-4 font-medium tracking-[0.06em] text-muted-foreground uppercase">
                {fact.label}
              </dt>
              <dd className="tnum mt-1 truncate text-[13px] leading-5 font-medium text-foreground">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </Panel>

      <BusinessRulesMethodology />
    </div>
  )
}
