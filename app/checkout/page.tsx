'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import {
  ArrowLeft,
  Loader2,
  ShieldCheck,
  Truck,
  Copy,
  Check,
  Upload,
  Smartphone,
} from 'lucide-react'
import { toast } from 'sonner'
import { useCartStore } from '@/lib/store'
import { Navbar } from '@/components/ui/navbar'
import { BottomNav } from '@/components/ui/bottom-nav'
import { useAuth } from '@/lib/useAuth'

interface ShippingEstimate {
  shippingCost: number
  totalWeightGrams: number
  estimatedDays: string
  city?: string
  state?: string
}

const UPI_ID = process.env.NEXT_PUBLIC_UPI_ID || ''
const UPI_NAME = process.env.NEXT_PUBLIC_UPI_NAME || 'Crystal Flora'
const UPI_QR_URL = process.env.NEXT_PUBLIC_UPI_QR_URL || ''

export default function CheckoutPage() {
  const router = useRouter()
  const { items, clearCart, total } = useCartStore()
  const { user, loading: authLoading } = useAuth({
    requireAuth: true,
    redirectTo: '/login?next=/checkout',
  })

  const [formData, setFormData] = useState({
    fullName: '',
    addressLine: '',
    city: '',
    pincode: '',
  })
  const [shipping, setShipping] = useState<ShippingEstimate | null>(null)
  const [estimating, setEstimating] = useState(false)
  const [transactionId, setTransactionId] = useState('')
  const [screenshotUrl, setScreenshotUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [copiedUpi, setCopiedUpi] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (authLoading) return

    if (items.length === 0) {
      toast.error('Your cart is empty')
      router.push('/cart')
      return
    }

    if (user) {
      setFormData((prev) => ({
        fullName: prev.fullName || user.name || '',
        addressLine: prev.addressLine || (user as any).addressLine || '',
        city: prev.city || (user as any).city || '',
        pincode: prev.pincode || (user as any).pincode || '',
      }))
    }
  }, [user, authLoading, items.length, router])

  // Auto-estimate Speed Post shipping when 6-digit pincode is entered
  useEffect(() => {
    const pin = formData.pincode.trim()
    if (!/^[0-9]{6}$/.test(pin) || items.length === 0) {
      setShipping(null)
      return
    }

    let cancelled = false
    const estimate = async () => {
      setEstimating(true)
      try {
        const res = await fetch('/api/shipping/estimate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pincode: pin,
            items: items.map((i) => ({ productId: i.id, quantity: i.quantity })),
          }),
        })
        if (!res.ok) return
        const data = await res.json()
        if (cancelled) return
        setShipping(data)
        if (data.city && !formData.city.trim()) {
          setFormData((prev) => ({ ...prev, city: data.city }))
        }
      } catch {
        // Non-blocking
      } finally {
        if (!cancelled) setEstimating(false)
      }
    }

    estimate()
    return () => {
      cancelled = true
    }
  }, [formData.pincode, items])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleCopyUpi = () => {
    if (!UPI_ID) return
    navigator.clipboard.writeText(UPI_ID)
    setCopiedUpi(true)
    toast.success('UPI ID copied!')
    setTimeout(() => setCopiedUpi(false), 2000)
  }

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const token = localStorage.getItem('token')
    if (!token) {
      toast.error('Please log in again.')
      router.push('/login?next=/checkout')
      return
    }

    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/upload/payment-proof', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to upload screenshot')
        return
      }
      setScreenshotUrl(data.url)
      toast.success('Payment screenshot uploaded!')
    } catch {
      toast.error('Upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.addressLine.trim() || !formData.city.trim() || !formData.pincode.trim()) {
      toast.error('Please fill in all shipping address fields')
      return
    }
    if (!/^[0-9]{6}$/.test(formData.pincode.trim())) {
      toast.error('Pincode must be exactly 6 digits')
      return
    }
    if (transactionId.trim().length < 6) {
      toast.error('Please enter your UPI Transaction ID / UTR')
      return
    }
    if (!screenshotUrl) {
      toast.error('Please upload your payment screenshot')
      return
    }

    const token = localStorage.getItem('token')
    if (!token) {
      toast.error('Session expired. Please log in again.')
      router.push('/login?next=/checkout')
      return
    }

    setLoading(true)
    try {
      const orderItems = items.map((i) => ({
        productId: i.id,
        quantity: i.quantity,
      }))

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: orderItems,
          addressLine: formData.addressLine.trim(),
          city: formData.city.trim(),
          pincode: formData.pincode.trim(),
          transactionId: transactionId.trim(),
          paymentScreenshot: screenshotUrl,
        }),
      })

      const data = await res.json()

      if (res.status === 401) {
        toast.error('Unauthorized. Please login.')
        router.push('/login?next=/checkout')
        return
      }

      if (res.status === 409 && data.error === 'DUPLICATE_UTR') {
        toast.error(data.message || 'This Transaction ID has already been used.')
        return
      }

      if (res.status === 400 && data.error === 'OUT_OF_STOCK') {
        toast.error('One or more items in your cart are out of stock!')
        router.push('/cart')
        return
      }

      if (!res.ok) {
        toast.error(data.error || 'Failed to place order. Please try again.')
        return
      }

      clearCart()
      toast.success('Order submitted! Payment is under review.')
      router.push(`/orders/${data.id}`)
    } catch {
      toast.error('Network error. Failed to place order.')
    } finally {
      setLoading(false)
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  const cartTotal = total()
  const shippingCost = shipping?.shippingCost ?? 0
  const grandTotal = cartTotal + shippingCost
  const upiDeepLink = UPI_ID
    ? `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(UPI_NAME)}&am=${grandTotal.toFixed(2)}&cu=INR`
    : ''

  return (
    <div className="min-h-screen bg-stone-50 pb-28">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => router.back()}
            className="p-2 rounded-full bg-secondary hover:bg-secondary/80 transition-colors"
            aria-label="Back"
          >
            <ArrowLeft className="w-4 h-4 text-foreground" />
          </button>
          <h1 className="font-serif text-2xl font-bold text-stone-900">Checkout</h1>
        </div>

        <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6">
            {/* Shipping Address Card */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200">
              <div className="flex items-center gap-2 mb-4">
                <Truck className="w-5 h-5 text-primary" />
                <h2 className="font-serif text-lg font-semibold text-stone-900">
                  Shipping Address (India Post Speed Post)
                </h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Full Name</label>
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    placeholder="Recipient's Name"
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Address Line</label>
                  <input
                    type="text"
                    name="addressLine"
                    value={formData.addressLine}
                    onChange={handleInputChange}
                    placeholder="House/Flat No., Street, Landmark"
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">Pincode (6 digits)</label>
                    <input
                      type="text"
                      name="pincode"
                      value={formData.pincode}
                      onChange={handleInputChange}
                      pattern="[0-9]{6}"
                      maxLength={6}
                      placeholder="e.g. 395007"
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-300 bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">City</label>
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      placeholder="City"
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-300 bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      required
                    />
                  </div>
                </div>

                {estimating && (
                  <p className="text-xs text-stone-500 flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Calculating Speed Post shipping charge...
                  </p>
                )}
                {shipping && !estimating && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-800">
                    Speed Post estimate: <strong>₹{shipping.shippingCost.toFixed(2)}</strong> ({shipping.totalWeightGrams}g) • Est. delivery: {shipping.estimatedDays}
                  </div>
                )}
              </div>
            </div>

            {/* UPI QR Payment Card */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200 space-y-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-primary" />
                <h2 className="font-serif text-lg font-semibold text-stone-900">
                  Pay via UPI QR
                </h2>
              </div>

              <p className="text-xs text-stone-600">
                Scan the QR code below using GPay, PhonePe, or Paytm and pay exactly{' '}
                <strong className="text-stone-900">₹{grandTotal.toFixed(2)}</strong>. Then enter your UTR / Transaction ID and upload the payment screenshot.
              </p>

              <div className="flex flex-col sm:flex-row items-center gap-5 bg-stone-50 p-4 rounded-xl border border-stone-200">
                {UPI_QR_URL ? (
                  <div className="relative w-44 h-44 rounded-xl overflow-hidden bg-white border border-stone-200 shrink-0">
                    <Image
                      src={UPI_QR_URL}
                      alt="UPI Payment QR Code"
                      fill
                      className="object-contain p-2"
                    />
                  </div>
                ) : (
                  <div className="w-44 h-44 rounded-xl bg-stone-200 flex items-center justify-center text-xs text-stone-500 text-center p-4 shrink-0">
                    UPI QR not configured yet
                  </div>
                )}

                <div className="flex-1 space-y-3 text-center sm:text-left">
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-stone-500 font-semibold">
                      UPI ID
                    </p>
                    <div className="flex items-center justify-center sm:justify-start gap-2 mt-1">
                      <code className="text-sm font-semibold text-stone-900 bg-white px-3 py-1 rounded-lg border border-stone-200">
                        {UPI_ID || 'Not configured'}
                      </code>
                      {UPI_ID && (
                        <button
                          type="button"
                          onClick={handleCopyUpi}
                          className="p-2 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 transition-colors"
                          aria-label="Copy UPI ID"
                        >
                          {copiedUpi ? (
                            <Check className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Copy className="w-4 h-4 text-stone-600" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {upiDeepLink && (
                    <a
                      href={upiDeepLink}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 transition-colors"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      Open UPI App
                    </a>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    UTR / Transaction ID *
                  </label>
                  <input
                    type="text"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="e.g. 432156789012"
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Payment Screenshot *
                  </label>
                  <label className="flex flex-col items-center justify-center w-full border-2 border-dashed border-stone-300 rounded-xl p-4 cursor-pointer hover:bg-stone-50 transition-colors">
                    {uploading ? (
                      <Loader2 className="w-5 h-5 animate-spin text-primary" />
                    ) : screenshotUrl ? (
                      <div className="flex items-center gap-3 w-full">
                        <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-stone-200 shrink-0">
                          <Image src={screenshotUrl} alt="Payment proof" fill className="object-cover" />
                        </div>
                        <div className="text-left">
                          <p className="text-xs font-semibold text-emerald-700">Screenshot uploaded</p>
                          <p className="text-[11px] text-stone-500">Click to replace</p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <Upload className="w-5 h-5 text-stone-400 mb-1" />
                        <span className="text-xs text-stone-600 font-medium">
                          Upload JPG, PNG, or WebP (max 5 MB)
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleScreenshotUpload}
                      className="hidden"
                      disabled={uploading}
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200 sticky top-24 space-y-5">
              <h2 className="font-serif text-lg font-semibold text-stone-900">Order Summary</h2>

              <div className="divide-y divide-stone-100 max-h-64 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.id} className="py-3 flex items-center gap-3">
                    <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-stone-100 shrink-0">
                      <Image
                        src={item.image || '/images/logo.png'}
                        alt={item.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-stone-900 truncate">{item.name}</p>
                      <p className="text-xs text-stone-500">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-xs font-bold text-stone-900">
                      ₹{((item.discountedPrice ?? item.price) * item.quantity).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="border-t border-stone-200 pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-stone-600">
                  <span>Subtotal</span>
                  <span>₹{cartTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>Speed Post Shipping</span>
                  <span>
                    {estimating ? (
                      'Calculating...'
                    ) : shipping ? (
                      `₹${shipping.shippingCost.toFixed(2)}`
                    ) : (
                      'Enter pincode'
                    )}
                  </span>
                </div>
                <div className="border-t border-stone-200 pt-2 flex justify-between font-bold text-base text-stone-900">
                  <span>Total Payable</span>
                  <span className="text-rose-600">₹{grandTotal.toFixed(2)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || uploading}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white py-3.5 rounded-full font-semibold text-sm transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Submitting Order...
                  </>
                ) : (
                  `Submit Payment • ₹${grandTotal.toFixed(2)}`
                )}
              </button>
            </div>
          </div>
        </form>
      </main>

      <BottomNav />
    </div>
  )
}
