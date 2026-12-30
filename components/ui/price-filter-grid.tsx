'use client'

import Link from 'next/link'

const PRICE_TIERS = [
  { label: 'Under', display: '₹199', href: '/products?maxPrice=199', subtitle: 'Cute minis & clips' },
  { label: 'Under', display: '₹599', href: '/products?minPrice=200&maxPrice=599', subtitle: 'Everyday favourites' },
  { label: 'Under', display: '₹999', href: '/products?minPrice=600&maxPrice=999', subtitle: 'Gift-ready bouquets' },
]

export function PriceFilterGrid() {
  return (
    <section className="px-4 py-6 bg-background">
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-3 gap-3 md:gap-4">
          {PRICE_TIERS.map((tier) => (
            <Link
              key={tier.href}
              href={tier.href}
              className="group relative flex flex-col items-center justify-center rounded-2xl border border-border bg-secondary/60 hover:bg-primary/10 hover:border-primary/40 px-3 py-6 md:py-8 text-center shadow-sm transition-all duration-200"
            >
              <span className="text-[11px] uppercase tracking-widest text-muted-foreground font-medium">
                {tier.label}
              </span>
              <span className="font-serif text-lg md:text-2xl font-bold text-foreground group-hover:text-primary mt-1">
                {tier.display}
              </span>
              <span className="hidden sm:block text-[11px] text-muted-foreground mt-1.5">
                {tier.subtitle}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
