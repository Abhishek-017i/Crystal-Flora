'use client'

import Link from 'next/link'

interface RelatedItem {
  id: string
  name: string
  images?: string[]
  image?: string
  price: number
  discountedPrice?: number | null
}

function ProductCard({ product }: { product: RelatedItem }) {
  const image = product.images?.[0] || product.image || '/images/logo.png'
  const effectivePrice = product.discountedPrice ?? product.price
  const hasDiscount =
    product.discountedPrice !== null &&
    product.discountedPrice !== undefined &&
    product.discountedPrice < product.price

  return (
    <Link
      href={`/products/${product.id}`}
      className="w-40 shrink-0 overflow-hidden rounded-2xl border border-border bg-card shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="relative aspect-square bg-blush">
        {hasDiscount && (
          <span className="absolute left-2 top-2 z-10 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground">
            Sale
          </span>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt={product.name}
          className="h-full w-full object-cover"
        />
      </div>
      <div className="p-3">
        <h3 className="truncate font-serif text-sm font-semibold text-foreground">
          {product.name}
        </h3>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-sm font-bold text-primary">₹{effectivePrice}</span>
          {hasDiscount && (
            <span className="text-xs text-muted-foreground line-through">
              ₹{product.price}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}

export function RelatedProducts({ products }: { products: RelatedItem[] }) {
  if (!products || products.length === 0) return null

  return (
    <section className="py-6">
      <h2 className="px-4 font-serif text-2xl font-bold text-foreground">You may also like</h2>
      <div className="mt-4 flex gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  )
}
