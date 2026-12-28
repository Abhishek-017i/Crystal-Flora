'use client'

import { useEffect } from 'react'
import { useWishlistStore } from '@/lib/store'

export function WishlistProvider() {
  const { setItems } = useWishlistStore()

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) return
    // Sync wishlist for authenticated user; clear stale tokens on 401
    fetch('/api/wishlist', {
      headers: { authorization: `Bearer ${token}` }
    })
      .then(res => {
        if (res.status === 401) {
          localStorage.removeItem('token')
          document.cookie = 'token=; Max-Age=0; path=/; SameSite=Lax'
          return null
        }
        return res.json()
      })
      .then(data => {
        if (!Array.isArray(data)) return
        setItems(data.map((item: any) => item.productId))
      })
      .catch(() => {})
  }, [])

  return null
}