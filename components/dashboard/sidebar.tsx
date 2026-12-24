'use client'

import Link, { useLinkStatus } from 'next/link'
import { usePathname } from 'next/navigation'
import { Candy, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { ANALYTICS_NAV, SETTINGS_NAV, type NavItem } from '@/lib/dashboard/nav'
import { cn } from '@/lib/utils'

function isActivePath(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        'flex min-w-0 items-center gap-2.5',
        compact ? 'justify-center' : 'px-1',
      )}
    >
      <div
        className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-primary text-primary-foreground"
        title={compact ? 'Nassau Candy Profitability' : undefined}
      >
        <Candy className="size-[19px]" strokeWidth={2} aria-hidden="true" />
      </div>
      {!compact && (
        <div className="min-w-0">
          <div className="truncate font-display text-[14px] leading-5 font-semibold tracking-[-0.01em] text-foreground">
            Nassau Candy
          </div>
          <div className="truncate text-[10px] leading-4 font-semibold tracking-[0.02em] text-muted-foreground uppercase">
            Profitability
          </div>
        </div>
      )}
    </div>
  )
}

function LinkPendingIndicator({ collapsed = false }: { collapsed?: boolean }) {
  const { pending } = useLinkStatus()
  return (
    <>
      <span
        aria-hidden="true"
        className={cn(
          'size-1.5 shrink-0 rounded-full bg-primary transition-opacity duration-150',
          collapsed ? 'absolute top-1.5 right-1.5' : 'ml-auto',
          pending ? 'animate-pulse opacity-100' : 'opacity-0',
        )}
      />
      {pending && <span className="sr-only">Loading section</span>}
    </>
  )
}

function NavLink({
  item,
  active,
  collapsed = false,
  onNavigate,
}: {
  item: NavItem
  active: boolean
  collapsed?: boolean
  onNavigate?: () => void
}) {
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      title={collapsed ? item.label : undefined}
      className={cn(
        'group relative flex items-center rounded-lg text-[13px] leading-5 font-medium transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none',
        collapsed ? 'justify-center px-0 py-2.5' : 'gap-2.5 px-3 py-2',
        active
          ? 'bg-brand-tint text-brand'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
    >
      {active && (
        <span
          className="absolute top-1/2 left-0 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-primary"
          aria-hidden="true"
        />
      )}
      <Icon
        className={cn(
          'size-4 shrink-0 transition-colors',
          active ? 'text-brand' : 'text-muted-foreground group-hover:text-foreground',
        )}
        strokeWidth={1.8}
        aria-hidden="true"
      />
      <span className={collapsed ? 'sr-only' : 'truncate'}>{item.label}</span>
      <LinkPendingIndicator collapsed={collapsed} />
    </Link>
  )
}

export function SidebarContent({
  onNavigate,
  collapsed = false,
  onToggleCollapse,
}: {
  onNavigate?: () => void
  collapsed?: boolean
  onToggleCollapse?: () => void
}) {
  const pathname = usePathname()

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground">
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-sidebar-border',
          collapsed ? 'justify-center px-2' : 'justify-between gap-1.5 px-4',
        )}
      >
        <BrandMark compact={collapsed} />
        {!collapsed && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none"
          >
            <PanelLeftClose className="size-4" strokeWidth={1.8} aria-hidden="true" />
          </button>
        )}
      </div>

      <nav
        aria-label="Dashboard sections"
        className={cn(
          'thin-scrollbar flex-1 overflow-y-auto py-4',
          collapsed ? 'px-2' : 'px-3',
        )}
      >
        {collapsed && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="mb-2 flex w-full items-center justify-center rounded-lg py-2.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none"
          >
            <PanelLeftOpen className="size-4" strokeWidth={1.8} aria-hidden="true" />
          </button>
        )}
        {!collapsed && <div className="label-caps px-3 pb-2">Analytics</div>}
        <div className="flex flex-col gap-0.5">
          {ANALYTICS_NAV.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              active={isActivePath(pathname, item.href)}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </nav>

      <div
        className={cn(
          'shrink-0 border-t border-sidebar-border py-3',
          collapsed ? 'px-2' : 'px-3',
        )}
      >
        <NavLink
          item={SETTINGS_NAV}
          active={isActivePath(pathname, SETTINGS_NAV.href)}
          collapsed={collapsed}
          onNavigate={onNavigate}
        />

        {collapsed ? (
          <div className="mt-3 flex justify-center border-t border-sidebar-border pt-3">
            <div
              className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground"
              title="Nassau Candy · Finance & Strategy"
            >
              NC
            </div>
          </div>
        ) : (
          <div className="mt-3 flex items-center gap-2.5 border-t border-sidebar-border px-2 pt-3">
            <div className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
              NC
            </div>
            <div className="min-w-0">
              <div className="truncate text-[12.5px] leading-4 font-medium text-foreground">
                Nassau Candy
              </div>
              <div className="truncate text-[11.5px] leading-4 text-muted-foreground">
                Finance &amp; Strategy
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
}: {
  collapsed: boolean
  onToggleCollapse: () => void
}) {
  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-40 hidden border-r border-sidebar-border transition-[width] duration-200 ease-out lg:block',
        collapsed ? 'w-[68px]' : 'w-[232px]',
      )}
    >
      <SidebarContent collapsed={collapsed} onToggleCollapse={onToggleCollapse} />
    </aside>
  )
}
