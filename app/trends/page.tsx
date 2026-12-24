import type { Metadata } from 'next'
import { TrendsPage } from '@/components/dashboard/trends/trends-page'

export const metadata: Metadata = {
  title: 'Trends',
}

export default function Page() {
  return <TrendsPage />
}
