'use client'

import { useState } from 'react'
import { ChevronDown, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Panel } from '../ui/panel'
import { StatusBadge } from '../ui/status-badge'
import { cn } from '@/lib/utils'

const MODEL_ASSUMPTIONS = [
  'Price and volume changes are applied independently.',
  'Demand elasticity is not modelled.',
  'Customer purchasing behaviour is assumed not to respond to price changes.',
  'Competitor pricing and external market conditions are excluded.',
  'Simulated results are estimates, not guaranteed outcomes.',
]

const DEMAND_ELASTICITY_DISCLAIMER =
  'Actual market outcomes may differ because demand elasticity and external market effects are not included.'

export function ModelAssumptions() {
  const [open, setOpen] = useState(true)

  return (
    <Panel
      title="Model assumptions"
      bodyClassName={open ? undefined : 'hidden'}
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-expanded={open}
          aria-controls="simulator-model-assumptions"
          onClick={() => setOpen((value) => !value)}
          className="h-7 gap-1.5 border-border bg-card px-2.5 text-[12px]"
        >
          {open ? 'Hide' : 'Show'}
          <ChevronDown
            className={cn('size-3.5 transition-transform duration-150', open && 'rotate-180')}
            aria-hidden="true"
          />
        </Button>
      }
    >
      <div id="simulator-model-assumptions" className="flex flex-col gap-3">
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/[0.07] px-3 py-2.5"
        >
          <TriangleAlert
            className="mt-0.5 size-4 shrink-0 text-warning"
            strokeWidth={1.9}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <StatusBadge tone="warning">Estimates only</StatusBadge>
            <p className="mt-1.5 text-[12.5px] leading-5 font-medium text-foreground">
              {DEMAND_ELASTICITY_DISCLAIMER}
            </p>
          </div>
        </div>

        <ul className="grid grid-cols-1 gap-x-8 gap-y-1.5 sm:grid-cols-2">
          {MODEL_ASSUMPTIONS.map((assumption) => (
            <li
              key={assumption}
              className="flex items-start gap-2 text-[12px] leading-5 text-muted-foreground"
            >
              <span
                className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/70"
                aria-hidden="true"
              />
              <span>{assumption}</span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  )
}
