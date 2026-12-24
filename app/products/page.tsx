import type { Metadata } from 'next'
import { ProductsPage } from '@/components/dashboard/products/products-page'

export const metadata: Metadata = {
  title: 'Product Profitability',
}

export default function Page() {
  return <ProductsPage />
}
