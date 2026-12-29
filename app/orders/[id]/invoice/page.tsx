'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Loader2, Printer } from 'lucide-react'

interface OrderItem {
  id: string
  quantity: number
  priceAtTime: number
  product?: { name: string; images?: string[] }
}

interface Order {
  id: string
  totalAmount: number
  shippingCost?: number
  status: string
  paymentStatus?: string
  transactionId?: string | null
  paymentRejectionReason?: string | null
  cancellationReason?: string | null
  addressLine: string
  city: string
  state?: string | null
  pincode: string
  createdAt: string
  acceptedAt?: string | null
  dispatchedAt?: string | null
  deliveredAt?: string | null
  cancelledAt?: string | null
  user?: {
    name?: string
    email?: string
    phone?: string | null
  }
  items: OrderItem[]
}

function fmtDateTime(iso?: string | null) {
  if (!iso) return 'Pending'
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatStatusLabel(status: string) {
  return (status || 'pending')
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

export default function OrderInvoicePage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [fetchedAt, setFetchedAt] = useState<string>('')

  useEffect(() => {
    setFetchedAt(
      new Date().toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    )
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    if (!token) {
      router.push('/login')
      return
    }
    fetch(`/api/orders/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load invoice')
        return res.json()
      })
      .then((data) => setOrder(data))
      .catch((err) => setError(err?.message || 'Failed to load invoice'))
      .finally(() => setLoading(false))
  }, [id, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background text-foreground p-6">
        <p className="text-sm font-medium">{error || 'Invoice not found'}</p>
        <button
          onClick={() => router.back()}
          className="px-4 py-2 rounded-full bg-primary text-primary-foreground text-sm"
        >
          Go Back
        </button>
      </div>
    )
  }

  const shippingCost = Number(order.shippingCost || 0)
  const subtotal = order.items.reduce((sum, i) => sum + i.priceAtTime * i.quantity, 0)
  const whatsapp = process.env.NEXT_PUBLIC_CLIENT_WHATSAPP || ''
  const st = order.status.toLowerCase()
  const isRejected = st === 'rejected' || order.paymentStatus === 'rejected'
  const isCancelled = st === 'cancelled'
  const cancelledAfterAccept = isCancelled && Boolean(order.acceptedAt)

  const paymentBadgeLabel =
    order.paymentStatus === 'verified'
      ? 'Payment Verified'
      : isRejected
      ? 'Payment Rejected'
      : 'Pending Verification'

  const paymentBadgeClass =
    order.paymentStatus === 'verified'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : isRejected
      ? 'bg-destructive/10 text-destructive border-destructive/20'
      : 'bg-amber-50 text-amber-700 border-amber-200'

  return (
    <div className="min-h-screen bg-secondary/40 py-8 px-4 print:bg-white print:p-0">
      {/* Top Action Bar (hidden on print) */}
      <div className="max-w-3xl mx-auto mb-4 flex items-center justify-between print:hidden">
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 text-sm text-foreground hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary hover:opacity-90 text-primary-foreground text-sm font-medium shadow-sm transition-opacity"
        >
          <Printer className="w-4 h-4" />
          Download / Print Invoice
        </button>
      </div>

      {/* Invoice Sheet */}
      <article className="max-w-3xl mx-auto bg-card border border-border rounded-2xl shadow-sm p-8 sm:p-10 print:shadow-none print:border-0 print:rounded-none print:p-6 space-y-8 text-foreground">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-border pb-6">
          <div className="flex items-center gap-4">
            <img
              src="/images/logo.png"
              alt="Crystal Flora"
              className="w-16 h-16 rounded-full object-cover border border-border shrink-0"
            />
            <div>
              <h1
                className="text-primary"
                style={{
                  fontFamily: 'var(--font-allura), cursive',
                  fontSize: 'clamp(40px, 6vw, 56px)',
                  fontWeight: 400,
                  lineHeight: 1.05,
                }}
              >
                Crystal Flora
              </h1>
              <p className="text-xs italic text-muted-foreground mt-0.5">
                Handcrafted blooms &amp; keepsakes
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Instagram:{' '}
                <a
                  href="https://www.instagram.com/crystalfloraa_"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline font-medium"
                >
                  @crystalfloraa_
                </a>
                {whatsapp ? ` • WhatsApp: +${whatsapp}` : ''}
              </p>
            </div>
          </div>

          <div className="sm:text-right space-y-1">
            <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-primary">
              Invoice
            </p>
            <p className="font-mono text-xs text-muted-foreground">
              INV-{order.id.slice(0, 8).toUpperCase()}
            </p>
            <p className="text-xs text-muted-foreground">{fmtDateTime(order.createdAt)}</p>
            <span
              className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${paymentBadgeClass}`}
            >
              {paymentBadgeLabel}
            </span>
          </div>
        </header>

        {/* Bill To / Payment Info */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
          <div className="space-y-1">
            <h2 className="uppercase tracking-wider text-[10px] font-semibold text-primary mb-2">
              Ship To
            </h2>
            <p className="font-semibold text-sm text-foreground">
              {order.user?.name || 'Customer'}
            </p>
            {order.user?.email && <p className="text-muted-foreground">{order.user.email}</p>}
            {order.user?.phone && <p className="text-muted-foreground">{order.user.phone}</p>}
            <p className="text-foreground/90 pt-1">{order.addressLine}</p>
            <p className="text-foreground/90">
              {order.city}
              {order.state ? `, ${order.state}` : ''} – {order.pincode}
            </p>
          </div>

          <div className="sm:text-right space-y-1">
            <h2 className="uppercase tracking-wider text-[10px] font-semibold text-primary mb-2">
              Order &amp; Payment
            </h2>
            <p className="text-muted-foreground">
              Order ID: <span className="font-mono text-foreground">{order.id}</span>
            </p>
            <p className="text-muted-foreground">
              Method: <span className="font-medium text-foreground">UPI Payment</span>
            </p>
            {order.transactionId && (
              <p className="text-muted-foreground">
                UTR: <span className="font-mono text-foreground">{order.transactionId}</span>
              </p>
            )}
          </div>
        </section>

        {/* Line Items Table */}
        <section>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-y border-border bg-secondary/60 text-primary uppercase tracking-wider text-[10px] font-semibold">
                <th className="py-3 px-3">Product</th>
                <th className="py-3 px-3 text-center">Qty</th>
                <th className="py-3 px-3 text-right">Unit Price</th>
                <th className="py-3 px-3 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 px-3 font-medium text-foreground">
                    {item.product?.name || 'Product'}
                  </td>
                  <td className="py-3 px-3 text-center text-muted-foreground">{item.quantity}</td>
                  <td className="py-3 px-3 text-right text-muted-foreground">
                    ₹{Number(item.priceAtTime).toFixed(2)}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold text-foreground">
                    ₹{(item.priceAtTime * item.quantity).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Totals */}
        <section className="flex justify-end">
          <div className="w-full sm:w-72 space-y-2 text-xs">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Shipping &amp; Handling</span>
              <span>₹{shippingCost.toFixed(2)}</span>
            </div>
            <div className="border-t border-border pt-2 flex justify-between text-sm font-bold text-primary">
              <span>Total Paid</span>
              <span>₹{Number(order.totalAmount).toFixed(2)}</span>
            </div>
          </div>
        </section>

        {/* Dynamic Order Timeline */}
        <section className="border-t border-border pt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="uppercase tracking-wider text-[10px] font-semibold text-primary">
              Order Timeline
            </h2>
            <p className="text-xs font-semibold text-foreground">
              Current Status:{' '}
              <span className="text-primary">{formatStatusLabel(order.status)}</span>
            </p>
          </div>

          {isRejected ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
              <div className="bg-secondary/50 rounded-lg p-3 border border-border">
                <p className="font-semibold text-foreground">Placed</p>
                <p className="text-muted-foreground mt-0.5">{fmtDateTime(order.createdAt)}</p>
              </div>
              <div className="bg-destructive/10 rounded-lg p-3 border border-destructive/30">
                <p className="font-semibold text-destructive">Rejected</p>
                <p className="text-destructive/80 mt-0.5">Payment verification failed</p>
              </div>
              <div className="bg-card rounded-lg p-3 border border-border">
                <p className="font-semibold text-primary">Seller Message</p>
                <p className="text-muted-foreground mt-0.5">
                  {order.paymentRejectionReason || 'Payment could not be verified.'}
                </p>
              </div>
            </div>
          ) : isCancelled ? (
            <div className={`grid grid-cols-1 ${cancelledAfterAccept ? 'sm:grid-cols-4' : 'sm:grid-cols-3'} gap-3 text-[11px]`}>
              <div className="bg-secondary/50 rounded-lg p-3 border border-border">
                <p className="font-semibold text-foreground">Placed</p>
                <p className="text-muted-foreground mt-0.5">{fmtDateTime(order.createdAt)}</p>
              </div>
              {cancelledAfterAccept && (
                <div className="bg-secondary/50 rounded-lg p-3 border border-border">
                  <p className="font-semibold text-foreground">Accepted</p>
                  <p className="text-muted-foreground mt-0.5">{fmtDateTime(order.acceptedAt)}</p>
                </div>
              )}
              <div className="bg-destructive/10 rounded-lg p-3 border border-destructive/30">
                <p className="font-semibold text-destructive">Cancelled</p>
                <p className="text-destructive/80 mt-0.5">{fmtDateTime(order.cancelledAt)}</p>
              </div>
              <div className="bg-card rounded-lg p-3 border border-border">
                <p className="font-semibold text-primary">Cancellation Reason</p>
                <p className="text-muted-foreground mt-0.5">
                  {order.cancellationReason || 'Cancelled by customer.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
              <div className="bg-secondary/50 rounded-lg p-3 border border-border">
                <p className="font-semibold text-foreground">Placed</p>
                <p className="text-muted-foreground mt-0.5">{fmtDateTime(order.createdAt)}</p>
              </div>
              <div className="bg-secondary/50 rounded-lg p-3 border border-border">
                <p className="font-semibold text-foreground">Accepted</p>
                <p className="text-muted-foreground mt-0.5">{fmtDateTime(order.acceptedAt)}</p>
              </div>
              <div className="bg-secondary/50 rounded-lg p-3 border border-border">
                <p className="font-semibold text-foreground">Out for Delivery</p>
                <p className="text-muted-foreground mt-0.5">{fmtDateTime(order.dispatchedAt)}</p>
              </div>
              <div className="bg-secondary/50 rounded-lg p-3 border border-border">
                <p className="font-semibold text-foreground">Delivered</p>
                <p className="text-muted-foreground mt-0.5">{fmtDateTime(order.deliveredAt)}</p>
              </div>
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="border-t border-border pt-5 text-[11px] text-muted-foreground space-y-1.5">
          <p className="text-center font-medium text-primary">
            Thank you for supporting handmade art.
          </p>
          <p className="text-center text-[10px]">
            This is a computer-generated invoice. For queries, contact us on WhatsApp.
          </p>
          <p className="text-center text-[10px] text-muted-foreground/80">
            No returns accepted. Orders cannot be cancelled once dispatched for delivery.
          </p>
          {fetchedAt && (
            <p className="text-right font-mono text-[10px] text-muted-foreground/70 pt-1">
              {fetchedAt}
            </p>
          )}
        </footer>
      </article>
    </div>
  )
}
