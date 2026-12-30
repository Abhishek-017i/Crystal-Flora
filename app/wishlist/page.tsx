'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import WishlistContent from '@/components/ui/wishlist-content'
import { Navbar } from '@/components/ui/navbar'
import { BottomNav } from '@/components/ui/bottom-nav'
import { useAuth } from '@/lib/useAuth'

export default function WishlistPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth({
    requireAuth: true,
    redirectTo: '/login?next=/wishlist',
  })
  const [wishlistItems, setWishlistItems] = useState<any[]>([])

  useEffect(() => {
    if (authLoading || !user) return
    const token = localStorage.getItem('token')
    const headers: Record<string, string> = {}
    if (token) headers.authorization = `Bearer ${token}`

    fetch('/api/wishlist', { headers })
      .then(res => {
        if (res.status === 401) {
          router.push('/login?next=/wishlist')
          return []
        }
        return res.json()
      })
      .then(data => {
        if (!Array.isArray(data)) return
        setWishlistItems(data.map((item: any) => ({
          id: item.product.id,
          name: item.product.name,
          originalPrice: item.product.price,
          discountedPrice: item.product.discountedPrice ?? item.product.price,
          image: item.product.images?.[0] ?? '/images/logo.png',
          isNew: false,
          isOnSale:
            item.product.discountedPrice !== null &&
            item.product.discountedPrice !== undefined &&
            item.product.discountedPrice < item.product.price
        })))
      })
      .catch(() => setWishlistItems([]))
  }, [authLoading, user, router])

  const removeFromWishlist = async (id: string) => {
    const token = localStorage.getItem('token')
    if (!token) return
    await fetch(`/api/wishlist?productId=${id}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${token}` }
    })
    setWishlistItems(wishlistItems.filter(item => item.id !== id))
  }

  return (
    <div className="bg-background min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 pb-20">
        <WishlistContent items={wishlistItems} onRemove={removeFromWishlist} />
      </main>
      <BottomNav />
    </div>
  )
}