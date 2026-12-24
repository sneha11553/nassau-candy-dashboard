import type { Metadata } from 'next'
import { CostMarginPage } from '@/components/dashboard/cost-margin/cost-margin-page'

export const metadata: Metadata = {
  title: 'Cost vs Margin',
}

export default function Page() {
  return <CostMarginPage />
}
