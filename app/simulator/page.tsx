import type { Metadata } from 'next'
import { SimulatorPage } from '@/components/dashboard/simulator/simulator-page'

export const metadata: Metadata = {
  title: 'What-If Simulator',
}

export default function Page() {
  return <SimulatorPage />
}
