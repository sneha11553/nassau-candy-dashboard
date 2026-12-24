import type { Metadata } from 'next'
import { DataQualityPage } from '@/components/dashboard/data-quality/data-quality-page'

export const metadata: Metadata = {
  title: 'Data Quality',
}

export default function Page() {
  return <DataQualityPage />
}
