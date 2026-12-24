import type { ProductRow } from './types'

const ART_BY_NAME: Record<string, string> = {
  'Wonka Bar - Fudge Mallows': '/images/products/fudge-mallows.webp',
  'Wonka Bar - Milk Chocolate': '/images/products/wonka-bar.webp',
  'Wonka Bar - Nutty Crunch Surprise': '/images/products/nutty-crunch-surprise.webp',
  'Wonka Bar - Scrumdiddlyumptious': '/images/products/scrumdiddlyumptious.webp',
  'Wonka Bar - Triple Dazzle Caramel': '/images/products/triple-dazzle-caramel.webp',
  'Everlasting Gobstopper': '/images/products/everlasting-gobstopper.webp',
  'Fizzy Lifting Drinks': '/images/products/fizzy-lifting-drinks.webp',
  'Fun Dip': '/images/products/fun-dip.webp',
  'Hair Toffee': '/images/products/hair-toffee.webp',
  'Laffy Taffy': '/images/products/laffy-taffy.webp',
  'Nerds': '/images/products/nerds.webp',
  'SweeTARTS': '/images/products/sweetarts.webp',
  'Kazookles': '/images/products/kazookles.webp',
  'Lickable Wallpaper': '/images/products/lickable-wallpaper.webp',
  'Wonka Gum': '/images/products/wonka-gum.webp',
}

const FALLBACK_BY_DIVISION: Record<string, string> = {
  Chocolate: '/images/products/wonka-bar.webp',
  Sugar: '/images/products/sugar-candy.webp',
  Other: '/images/products/kazookles.webp',
}

export function productArt(product: Pick<ProductRow, 'name' | 'division'>): string {
  return (
    ART_BY_NAME[product.name] ??
    FALLBACK_BY_DIVISION[product.division] ??
    '/images/products/sugar-candy.webp'
  )
}
