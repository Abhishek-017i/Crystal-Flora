"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { Menu, Search, ShoppingBag, X } from "lucide-react"
import { useCartStore } from '@/lib/store'
import { useRouter } from 'next/navigation'

interface NavCategory {
  id: string
  name: string
  slug: string
}

export function Navbar() {
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [categories, setCategories] = useState<NavCategory[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const cartItems = useCartStore(state => state.items)
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0)
  const router = useRouter()

  useEffect(() => {
    fetch('/api/categories')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setCategories(data)
      })
      .catch(() => {})
  }, [])

  const handleSearchSubmit = (e?: React.FormEvent) => {
    e?.preventDefault()
    const trimmed = searchQuery.trim()
    if (!trimmed) return
    router.push(`/products?search=${encodeURIComponent(trimmed)}`)
    setIsSearchOpen(false)
    setSearchQuery("")
  }

  return (
    <>
    <header className="sticky top-0 z-50 w-full bg-secondary/95 backdrop-blur-sm border-b border-border">
      <div className="flex items-center justify-between px-4 py-3 gap-2">
        {/* Menu + Logo */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="p-2 -ml-2 text-foreground hover:text-primary transition-colors shrink-0"
            aria-label="Open categories menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link href="/" className="flex items-center gap-2 min-w-0">
            <Image
              src="/images/logo.png"
              alt="Crystal Flora"
              width={36}
              height={36}
              className="rounded-full shrink-0"
            />
            <span
              className="text-2xl sm:text-3xl text-olive-green leading-none whitespace-nowrap"
              style={{ fontFamily: 'var(--font-allura), cursive', fontWeight: 400 }}
            >
              Crystal Flora
            </span>
          </Link>
        </div>

        {/* Search and Cart */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsSearchOpen((prev) => !prev)}
            className="p-2 text-foreground hover:text-primary transition-colors"
            aria-label={isSearchOpen ? "Close search" : "Open search"}
          >
            {isSearchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
          </button>

          {/* Cart */}
          <button
            type="button"
            onClick={() => router.push('/cart')}
            className="relative p-2 text-foreground hover:text-primary transition-colors"
            aria-label="Open cart"
          >
            <ShoppingBag className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-5 h-5 flex items-center justify-center text-[10px] font-semibold text-primary-foreground bg-primary rounded-full">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Expandable Full-Width Search Bar (clean on mobile & desktop) */}
      {isSearchOpen && (
        <form
          onSubmit={handleSearchSubmit}
          className="px-4 pb-3 pt-1 border-t border-border/50 bg-secondary/95"
        >
          <div className="relative max-w-xl mx-auto flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                autoFocus
                placeholder="Search bouquets, bracelets, clips..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-10 pr-4 text-sm bg-background border border-border rounded-full focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <button
              type="submit"
              disabled={!searchQuery.trim()}
              className="h-10 px-4 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 shrink-0"
            >
              Search
            </button>
          </div>
        </form>
      )}
    </header>

    {/* Category Sidebar Drawer */}
    {isDrawerOpen && (
      <div className="fixed inset-0 z-[60] flex">
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-xs"
          onClick={() => setIsDrawerOpen(false)}
          aria-hidden="true"
        />
        <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-background border-r border-border shadow-xl flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-secondary/60">
            <span className="font-serif text-lg font-semibold text-olive-green">
              Shop by Category
            </span>
            <button
              onClick={() => setIsDrawerOpen(false)}
              className="p-1.5 rounded-full hover:bg-secondary transition-colors"
              aria-label="Close menu"
            >
              <X className="w-5 h-5 text-foreground" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            <Link
              href="/products"
              onClick={() => setIsDrawerOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-foreground hover:bg-secondary transition-colors"
            >
              All Products
            </Link>
            <div className="pt-2 pb-1 px-3 text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
              Categories
            </div>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${encodeURIComponent(cat.slug)}`}
                onClick={() => setIsDrawerOpen(false)}
                className="block px-3 py-2.5 rounded-xl text-sm text-foreground hover:bg-secondary hover:text-primary transition-colors"
              >
                {cat.name}
              </Link>
            ))}

            <div className="border-t border-border my-3" />

            <Link
              href="/products?maxPrice=199"
              onClick={() => setIsDrawerOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              Under ₹199
            </Link>
            <Link
              href="/products?minPrice=200&maxPrice=599"
              onClick={() => setIsDrawerOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              Under ₹599
            </Link>
            <Link
              href="/products?minPrice=600&maxPrice=999"
              onClick={() => setIsDrawerOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              Under ₹999
            </Link>

            <div className="border-t border-border my-3" />

            <Link
              href="/about"
              onClick={() => setIsDrawerOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-secondary transition-colors"
            >
              About Us
            </Link>
            <Link
              href="/support"
              onClick={() => setIsDrawerOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-secondary transition-colors"
            >
              Help &amp; Support
            </Link>
          </nav>
        </aside>
      </div>
    )}
    </>
  )
}
