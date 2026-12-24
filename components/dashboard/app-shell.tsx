'use client'

import { useState, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { CircleAlert, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { useDashboard } from './dashboard-provider'
import { NavigationProgress } from './navigation-progress'
import { PageSkeleton } from './page-skeleton'
import { CandyBackdrop } from './three/candy-backdrop'
import { StageHostProvider } from './three/stage-host'
import { cn } from '@/lib/utils'
import { Sidebar, SidebarContent } from './sidebar'
import { Topbar } from './topbar'

function LoadError() {
  const { error, retry } = useDashboard()
  return (
    <div className="panel mx-auto mt-6 flex max-w-md flex-col items-center gap-3 px-6 py-10 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-negative/10 text-negative">
        <CircleAlert className="size-5" aria-hidden="true" />
      </span>
      <div>
        <h2 className="text-[15px] font-semibold text-foreground">Could not load the dataset</h2>
        <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
          {error?.message ?? 'The profitability dataset could not be loaded.'} Check your
          connection and try again.
        </p>
      </div>
      <Button type="button" variant="outline" size="sm" onClick={retry} className="mt-1 gap-1.5">
        <RotateCcw className="size-3.5" aria-hidden="true" />
        Try again
      </Button>
    </div>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const { status } = useDashboard()
  const pathname = usePathname()
  const [navOpen, setNavOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  return (
    <StageHostProvider>
      <div className="min-h-svh bg-background">
        <CandyBackdrop />
        <NavigationProgress />
        <Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((value) => !value)} />

        <Sheet open={navOpen} onOpenChange={setNavOpen}>
          <SheetContent
            side="left"
            showCloseButton={false}
            className="w-[268px] gap-0 border-sidebar-border bg-sidebar p-0"
          >
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <SidebarContent onNavigate={() => setNavOpen(false)} />
          </SheetContent>
        </Sheet>

        <div
          className={cn(
            'relative z-10 flex min-h-svh min-w-0 flex-col transition-[padding] duration-200 ease-out',
            collapsed ? 'lg:pl-[68px]' : 'lg:pl-[232px]',
          )}
        >
          <Topbar onOpenNav={() => setNavOpen(true)} />
          <main className="mx-auto w-full max-w-[1440px] min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div key={pathname} className="route-enter min-w-0">
              {status === 'loading' ? <PageSkeleton /> : status === 'error' ? <LoadError /> : children}
            </div>
          </main>
        </div>
      </div>
    </StageHostProvider>
  )
}
