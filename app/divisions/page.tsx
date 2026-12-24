import type { Metadata } from 'next'
import { DivisionsPage } from '@/components/dashboard/divisions/divisions-page'

export const metadata: Metadata = {
  title: 'Division Performance',
}

export default function Page() {
  return <DivisionsPage />
}
