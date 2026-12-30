'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Heart, Sparkles, Gift, MessageCircle } from 'lucide-react'
import { Navbar } from '@/components/ui/navbar'
import { BottomNav } from '@/components/ui/bottom-nav'
import { WhatsAppButton } from '@/components/ui/whatsapp-button'

const HIGHLIGHTS = [
  {
    icon: Sparkles,
    title: 'Handcrafted with Care',
    description: 'Every bouquet, bracelet, necklace, keychain, and hair clip is carefully handmade in small batches.',
  },
  {
    icon: Heart,
    title: 'Made to Last',
    description: 'Unlike fresh flowers that fade, our fabric blooms and keepsakes stay beautiful forever.',
  },
  {
    icon: Gift,
    title: 'Gift-Ready & Customizable',
    description: 'Perfect for birthdays, anniversaries, and thoughtful surprises — message us on WhatsApp for custom colors or sets.',
  },
]

export default function AboutPage() {
  const rawPhone = (process.env.NEXT_PUBLIC_CLIENT_WHATSAPP || '').replace(/\D/g, '')
  const phone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone

  return (
    <div className="min-h-screen bg-background pb-24">
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        {/* Hero */}
        <section className="rounded-3xl border border-border bg-secondary/50 p-6 md:p-10 text-center space-y-4">
          <div className="flex justify-center">
            <Image
              src="/images/logo.png"
              alt="Crystal Flora"
              width={72}
              height={72}
              className="rounded-full border border-border shadow-sm"
            />
          </div>
          <h1
            className="text-5xl md:text-6xl text-olive-green leading-tight"
            style={{ fontFamily: 'var(--font-allura), cursive', fontWeight: 400 }}
          >
            Crystal Flora
          </h1>
          <p className="font-serif text-base md:text-lg text-foreground/90 italic">
            &ldquo;Handcrafted blooms &amp; keepsakes, made with love in India.&rdquo;
          </p>
          <p className="text-sm text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Crystal Flora began with a simple idea: creating delicate, lasting pieces that bring warmth to everyday moments and make gifting truly personal. From timeless bouquets to dainty accessories, every item is made by hand with attention to detail.
          </p>
        </section>

        {/* Values */}
        <section className="grid gap-4 md:grid-cols-3">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-border bg-card p-5 shadow-sm space-y-2.5 text-center"
              >
                <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-secondary text-primary">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="font-serif text-base font-semibold text-foreground">
                  {item.title}
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </div>
            )
          })}
        </section>

        {/* CTA */}
        <section className="rounded-2xl border border-border bg-card p-6 text-center space-y-4 shadow-sm">
          <h2 className="font-serif text-xl font-semibold text-foreground">
            Have something special in mind?
          </h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            We love creating custom bouquets and gift hampers. Reach out to us anytime or explore our latest collection.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <Link
              href="/products"
              className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              Explore Collection
            </Link>
            {phone && (
              <a
                href={`https://wa.me/${phone}?text=${encodeURIComponent("Hi! I'd love to know more about Crystal Flora.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-white text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Chat on WhatsApp
              </a>
            )}
          </div>
          <p className="text-xs text-muted-foreground pt-2">
            Follow us on Instagram:{' '}
            <a
              href="https://www.instagram.com/crystalfloraa_"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              @crystalfloraa_
            </a>
          </p>
        </section>
      </main>

      <WhatsAppButton />
      <BottomNav />
    </div>
  )
}
