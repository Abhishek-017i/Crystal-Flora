'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Sparkles, Minus, Plus, Trash2, ShoppingBag, MessageCircle } from 'lucide-react'
import { toast } from 'sonner'
import { PhotoCarousel } from './photo-carousel'
import { StarRating } from './star-rating'
import { ReviewsSection } from './reviews-section'
import { RelatedProducts } from './related-products'
import { useCartStore } from '@/lib/store'
import { BottomNav } from '@/components/ui/bottom-nav'
import { WhatsAppButton } from '@/components/ui/whatsapp-button'
import { Navbar } from '@/components/ui/navbar'

export function ProductDetail() {
  const params = useParams()
  const router = useRouter()
  const [wishlisted, setWishlisted] = useState(false)
  const [descExpanded, setDescExpanded] = useState(false)
  const [product, setProduct] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const { items, addItem, updateQuantity, removeItem } = useCartStore()
  const cartItem = items.find((i) => i.id === product?.id)
  const cartQty = cartItem?.quantity ?? 0

  useEffect(() => {
    if (params?.id) {
      fetch(`/api/products/${params.id}`)
        .then(res => res.json())
        .then(data => {
          setProduct(data)
          setLoading(false)
        })
    }
  }, [params?.id])

  if (loading) return <div className="min-h-screen bg-background animate-pulse" />
  if (!product) return <div className="min-h-screen bg-background flex items-center justify-center">Product not found</div>

  const effectivePrice = product.discountedPrice ?? product.price ?? 0
  const hasDiscount =
    product.discountedPrice !== null &&
    product.discountedPrice !== undefined &&
    product.discountedPrice < (product.price ?? 0)
  const savings = hasDiscount ? (product.price ?? 0) - product.discountedPrice : 0
  const reviews = Array.isArray(product.reviews) ? product.reviews : []
  const reviewCount = reviews.length
  const averageRating =
    reviewCount > 0
      ? Number((reviews.reduce((sum: number, r: any) => sum + (r.rating ?? 0), 0) / reviewCount).toFixed(1))
      : 0
  const fullDescription = product.description || ''
  const isLongDescription = fullDescription.length > 160
  const displayedDescription =
    descExpanded || !isLongDescription
      ? fullDescription
      : `${fullDescription.slice(0, 160)}...`

  function scrollToReviews() {
    document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' })
  }
  return (
    <main className="mx-auto min-h-screen max-w-md bg-background pb-28 md:max-w-2xl">
      <Navbar />
      {/* Top bar
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/90 px-4 py-3 backdrop-blur-md">
        <button
          type="button"
          aria-label="Go back"
          className="flex size-9 items-center justify-center rounded-full bg-blush text-foreground"
        >
          <ArrowLeft size={18} />
        </button>
        <h1 className="font-serif text-lg font-semibold text-foreground">Product Details</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Share product"
            className="flex size-9 items-center justify-center rounded-full bg-blush text-foreground"
          >
            <Share2 size={17} />
          </button>
          <button
            type="button"
            aria-label="Add to wishlist"
            onClick={() => setWishlisted((v) => !v)}
            className="flex size-9 items-center justify-center rounded-full bg-blush"
          >
            <Heart
              size={17}
              className={wishlisted ? 'text-primary' : 'text-foreground'}
              fill={wishlisted ? 'currentColor' : 'none'}
            />
          </button>
        </div>
      </header> */}

      {/* Photo carousel */}
      <PhotoCarousel 
        images={product.images?.length > 0 ? product.images : ['/images/logo.png']} 
        alt={product.name}
        productId={product.id}
      />

      {/* Product info */}
      <section className="px-4 pt-5">
        <span className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
          <Sparkles size={12} />
          Handcrafted with love
        </span>
        <h2 className="mt-3 font-serif text-3xl font-bold leading-tight text-foreground text-balance">
          {product.name}
        </h2>

        <button
          type="button"
          onClick={scrollToReviews}
          className="mt-2 flex items-center gap-2"
        >
          <StarRating rating={averageRating} size={16} />
          <span className="text-sm font-medium text-foreground">{averageRating}</span>
          <span className="text-sm text-primary underline-offset-2 hover:underline">
            Read {reviewCount} {reviewCount === 1 ? 'Review' : 'Reviews'}
          </span>
        </button>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {hasDiscount && (
            <span className="text-base text-muted-foreground line-through">
              ₹{product.price}
            </span>
          )}
          <span className="font-serif text-3xl font-bold text-primary">₹{effectivePrice}</span>
          {hasDiscount && (
            <span className="rounded-full bg-save/10 px-2.5 py-1 text-xs font-semibold text-save">
              You save ₹{savings}
            </span>
          )}
        </div>
      </section>

      {/* Description */}
      {fullDescription && (
        <section className="px-4 pt-6">
          <h3 className="font-serif text-xl font-bold text-foreground">Description</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {displayedDescription}
          </p>
          {isLongDescription && (
            <button
              type="button"
              onClick={() => setDescExpanded((v) => !v)}
              className="mt-1 text-sm font-medium text-primary"
            >
              {descExpanded ? 'Read less' : 'Read more'}
            </button>
          )}
        </section>
      )}

      {/* Quantity selector (only visible when product is in cart) */}
      {cartQty > 0 && (
        <section className="flex flex-col items-center px-4 pt-6">
          <span className="text-sm font-medium text-muted-foreground">In Cart</span>
          <div className="mt-2 flex items-center gap-5 rounded-full border border-border bg-card px-2 py-1.5 shadow-sm">
            <button
              type="button"
              aria-label={cartQty === 1 ? 'Remove from cart' : 'Decrease quantity'}
              onClick={() => {
                if (cartQty <= 1) {
                  removeItem(product.id)
                  toast.success(`Removed ${product.name} from cart`)
                } else {
                  updateQuantity(product.id, cartQty - 1)
                }
              }}
              className="flex size-9 items-center justify-center rounded-full bg-blush text-primary transition-colors hover:bg-accent"
            >
              {cartQty === 1 ? <Trash2 size={16} /> : <Minus size={16} />}
            </button>
            <span className="w-6 text-center font-serif text-lg font-semibold text-foreground">
              {cartQty}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => updateQuantity(product.id, cartQty + 1)}
              className="flex size-9 items-center justify-center rounded-full bg-blush text-primary transition-colors hover:bg-accent"
            >
              <Plus size={16} />
            </button>
          </div>
        </section>
      )}

      {/* Action buttons */}
      <section className="flex flex-col gap-3 px-4 pt-6">
        <button
          type="button"
          onClick={() => {
            addItem({
              id: product.id,
              name: product.name,
              price: product.price,
              discountedPrice: product.discountedPrice,
              image: product.images?.[0] ?? '/images/logo.png',
              quantity: 1
            })
            toast.success(
              cartQty > 0
                ? `Updated quantity to ${cartQty + 1}`
                : `Added ${product.name} to cart`
            )
          }}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3.5 font-semibold text-primary-foreground shadow-sm transition-colors hover:opacity-90"
        >
          <ShoppingBag size={18} />
          {cartQty > 0 ? `Add Another (${cartQty} in Cart)` : 'Add to Cart'}
        </button>
        <button
          type="button"
          onClick={() => {
            const expressItem = {
              id: product.id,
              name: product.name,
              price: product.price,
              discountedPrice: product.discountedPrice,
              image: product.images?.[0] ?? '/images/logo.png',
              quantity: cartQty > 0 ? cartQty : 1
            }
            sessionStorage.setItem('expressCheckout', JSON.stringify(expressItem))
            router.push('/checkout?express=true')
          }}
          className="w-full rounded-full border border-primary py-3.5 font-semibold text-primary transition-colors hover:bg-blush"
        >
          Buy Now
        </button>
        {process.env.NEXT_PUBLIC_CLIENT_WHATSAPP && (
          <button
            type="button"
            onClick={() => {
              const raw = (process.env.NEXT_PUBLIC_CLIENT_WHATSAPP || '').replace(/\D/g, '')
              const phone = raw.length === 10 ? `91${raw}` : raw
              const message = `Hi! I want to place a custom order for: ${product.name}`
              window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank')
            }}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] hover:bg-[#20bd5a] py-3.5 font-semibold text-white shadow-sm transition-colors"
          >
            <MessageCircle size={18} />
            Custom Order via WhatsApp
          </button>
        )}
      </section>

      {/* You may also like */}
      <RelatedProducts products={product.relatedProducts ?? []} />

      {/* Reviews */}
      <ReviewsSection
        productId={product.id}
        reviews={reviews}
        averageRating={averageRating}
        onReviewAdded={(newReview: any) => {
          setProduct((prev: any) =>
            prev ? { ...prev, reviews: [newReview, ...(prev.reviews ?? [])] } : prev
          )
        }}
      />

      <BottomNav />
      <WhatsAppButton />
      {/* Sticky Bottom Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md border-t border-border bg-background/95 px-4 py-3 backdrop-blur-md md:max-w-2xl">
        <div className="flex items-center gap-4">
          <div className="flex flex-col">
            {hasDiscount && (
              <span className="text-xs text-muted-foreground line-through">₹{product.price}</span>
            )}
            <span className="font-serif text-xl font-bold text-primary">₹{effectivePrice}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              addItem({
                id: product.id,
                name: product.name,
                price: product.price,
                discountedPrice: product.discountedPrice,
                image: product.images?.[0] ?? '/images/logo.png',
                quantity: 1
              })
              toast.success(
                cartQty > 0
                  ? `Updated quantity to ${cartQty + 1}`
                  : `Added ${product.name} to cart`
              )
            }}
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-primary py-3.5 font-semibold text-primary-foreground shadow-sm transition-colors hover:opacity-90"
          >
            <ShoppingBag size={18} />
            {cartQty > 0 ? `Add Another (${cartQty})` : 'Add to Cart'}
          </button>
        </div>
      </div>
    </main>
  )
}
