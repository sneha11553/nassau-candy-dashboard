import Image from 'next/image'
import { productArt } from '@/lib/dashboard/product-art'
import type { ProductRow } from '@/lib/dashboard/types'
import { cn } from '@/lib/utils'

export function ProductArt({
  product,
  className,
  sizes = '96px',
}: {
  product: Pick<ProductRow, 'name' | 'division'>
  className?: string
  sizes?: string
}) {
  return (
    <Image
      src={productArt(product)}
      alt=""
      width={320}
      height={240}
      sizes={sizes}
      className={cn(
        'h-full w-full object-contain mix-blend-multiply',
        className,
      )}
    />
  )
}
