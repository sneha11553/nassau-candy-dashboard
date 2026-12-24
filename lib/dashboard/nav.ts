import {
  ChartColumnBig,
  ChartScatter,
  Database,
  Layers,
  LayoutDashboard,
  Package,
  Settings,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  title: string
  description: string
  icon: LucideIcon
}

export const ANALYTICS_NAV: NavItem[] = [
  {
    href: '/',
    label: 'Overview',
    title: 'Overview',
    description: 'Revenue, cost and margin performance across product lines',
    icon: LayoutDashboard,
  },
  {
    href: '/products',
    label: 'Product Profitability',
    title: 'Product Profitability',
    description: 'Rankings, margins and contribution for every product',
    icon: Package,
  },
  {
    href: '/divisions',
    label: 'Division Performance',
    title: 'Division Performance',
    description: 'Revenue, profit and margin across Chocolate, Sugar and Other',
    icon: Layers,
  },
  {
    href: '/cost-margin',
    label: 'Cost vs Margin',
    title: 'Cost vs Margin',
    description: 'Unit economics at product level, with low-margin products flagged',
    icon: ChartScatter,
  },
  {
    href: '/concentration',
    label: 'Profit Concentration',
    title: 'Profit Concentration',
    description: 'Pareto analysis, geographic dependency and factory footprint',
    icon: ChartColumnBig,
  },
  {
    href: '/trends',
    label: 'Trends',
    title: 'Trends',
    description: 'Monthly revenue, profit and margin with prior-period comparisons',
    icon: TrendingUp,
  },
  {
    href: '/simulator',
    label: 'What-If Simulator',
    title: 'What-If Simulator',
    description: 'Model pricing, cost and volume scenarios against actual results',
    icon: SlidersHorizontal,
  },
  {
    href: '/data-quality',
    label: 'Data Quality',
    title: 'Data Quality',
    description: 'Cleaning pipeline report: record counts, missing values and mapping checks',
    icon: Database,
  },
]

export const SETTINGS_NAV: NavItem = {
  href: '/settings',
  label: 'Settings',
  title: 'Settings',
  description: 'Appearance, analysis defaults, methodology and data source',
  icon: Settings,
}

export const ALL_NAV: NavItem[] = [...ANALYTICS_NAV, SETTINGS_NAV]

export function findNavItem(pathname: string): NavItem {
  return (
    ALL_NAV.find((item) => item.href === pathname) ??
    ALL_NAV.find((item) => item.href !== '/' && pathname.startsWith(item.href)) ??
    ANALYTICS_NAV[0]
  )
}
