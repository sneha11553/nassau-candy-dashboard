'use client'

import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useDashboardReady } from './dashboard-provider'
import { EmptyState } from './ui/empty-state'

export function NoDataState() {
  const { actions } = useDashboardReady()
  return (
    <div className="panel p-5">
      <EmptyState
        title="No orders match the current filters"
        action={
          <Button type="button" variant="outline" size="sm" onClick={actions.resetFilters} className="gap-1.5">
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Reset filters
          </Button>
        }
      />
    </div>
  )
}
