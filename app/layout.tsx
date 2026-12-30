import type { Metadata, Viewport } from 'next'
import { DM_Sans, Playfair_Display, Allura } from 'next/font/google'
import './globals.css'
import { WishlistProvider } from '@/components/ui/wishlist-provider'
import { NextAuthProvider } from '@/components/ui/session-provider'
import { Toaster } from '@/components/ui/sonner'

const dmSans = DM_Sans({ 
  subsets: ["latin"],
  variable: '--font-dm-sans',
})

const playfair = Playfair_Display({ 
  subsets: ["latin"],
  variable: '--font-playfair',
})

const allura = Allura({
  subsets: ["latin"],
  weight: "400",
  variable: '--font-allura',
})

export const metadata: Metadata = {
  title: 'Crystal Flora | Handcrafted Blooms & Keepsakes',
  description: 'Discover beautifully handcrafted fabric flowers, bracelets, necklaces, keychains and hair clips.',
  keywords: ['handmade', 'fabric flowers', 'bracelets', 'necklaces', 'keychains', 'hair clips', 'bouquets', 'gifts'],
  icons: {
    icon: '/images/logo.png?v=2',
    shortcut: '/images/logo.png?v=2',
    apple: '/images/logo.png?v=2',
  },
}

export const viewport: Viewport = {
  themeColor: '#f5e6e0',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background">
      <body className={`${dmSans.variable} ${playfair.variable} ${allura.variable} font-sans antialiased`}>
        <NextAuthProvider>
          <WishlistProvider />
          <Toaster position="top-right" richColors />
          {children}
        </NextAuthProvider>
      </body>
    </html>
  )
}