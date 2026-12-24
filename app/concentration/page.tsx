import type { Metadata } from 'next'
import { ConcentrationPage } from '@/components/dashboard/concentration/concentration-page'

export const metadata: Metadata = {
  title: 'Profit Concentration',
}

export default function Page() {
  return <ConcentrationPage />
}
