'use client'

import Link from 'next/link'
import { MessageCircle, Package, HelpCircle, ChevronRight } from 'lucide-react'
import { Navbar } from '@/components/ui/navbar'
import { BottomNav } from '@/components/ui/bottom-nav'
import { WhatsAppButton } from '@/components/ui/whatsapp-button'

const FAQS = [
  {
    q: 'How does payment verification work?',
    a: 'After scanning the UPI QR and placing your order with your UTR/transaction ID and payment screenshot, we verify your payment manually. Once verified, your order moves to Accepted.',
  },
  {
    q: 'How are shipping & handling charges calculated?',
    a: 'Shipping & handling is calculated automatically at checkout based on your delivery pincode and the size/weight of the items in your order.',
  },
  {
    q: 'Can I cancel my order?',
    a: 'Yes — you can cancel your order from the My Orders page as long as it has not been dispatched (Out for Delivery). Once dispatched, orders cannot be cancelled.',
  },
  {
    q: 'Do you accept returns or exchanges?',
    a: 'Because every piece is handcrafted, we do not accept returns or exchanges. If an item arrives damaged, please message us on WhatsApp with photos right away.',
  },
  {
    q: 'Can I request a custom order or gift hamper?',
    a: 'Absolutely! Tap the WhatsApp button below or on any product page to discuss custom colors, names, or bulk gifting.',
  },
]

export default function SupportPage() {
  const rawPhone = (process.env.NEXT_PUBLIC_CLIENT_WHATSAPP || '').replace(/\D/g, '')
  const phone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone

  return (
    <div className="min-h-screen bg-background pb-24">
      <Navbar />

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
            <HelpCircle className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-2xl md:text-3xl font-bold text-foreground">
            Help &amp; Support
          </h1>
          <p className="text-sm text-muted-foreground">
            Have a question about an order, custom request, or product? We&apos;re happy to help.
          </p>
        </div>

        {/* Contact Options */}
        <section className="space-y-3">
          {phone && (
            <a
              href={`https://wa.me/${phone}?text=${encodeURIComponent('Hi! I need help with Crystal Flora.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-2xl border border-border bg-card p-4 shadow-sm hover:border-[#25D366]/60 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-full bg-[#25D366]/15 text-[#1da851]">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">WhatsApp Support</p>
                  <p className="text-xs text-muted-foreground">Fastest reply for orders &amp; custom requests</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </a>
          )}

          <a
            href="https://www.instagram.com/crystalfloraa_"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-2xl border border-border bg-card p-4 shadow-sm hover:border-primary/50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-secondary text-primary">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Instagram DM</p>
                <p className="text-xs text-muted-foreground">@crystalfloraa_</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </a>

          <Link
            href="/orders"
            className="flex items-center justify-between rounded-2xl border border-border bg-card p-4 shadow-sm hover:border-primary/50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-secondary text-primary">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Track My Orders</p>
                <p className="text-xs text-muted-foreground">View order status, invoices &amp; cancellation</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
        </section>

        {/* FAQs */}
        <section className="space-y-3 pt-2">
          <h2 className="font-serif text-xl font-semibold text-foreground">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-border bg-card p-4 shadow-sm space-y-1.5"
              >
                <h3 className="text-sm font-semibold text-foreground">{item.q}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <WhatsAppButton />
      <BottomNav />
    </div>
  )
}
