'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Truck,
  PackageCheck,
  RotateCcw,
  MapPin,
  Loader2,
  AlertCircle,
  FileText,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { useCartStore } from '@/lib/store'
import { Navbar } from '@/components/ui/navbar'
import { BottomNav } from '@/components/ui/bottom-nav'
import { useAuth } from '@/lib/useAuth'

interface OrderProduct {
  id: string
  name: string
  images: string[]
}

interface OrderItem {
  id: string
  productId: string
  quantity: number
  priceAtTime: number
  product: OrderProduct
}

interface OrderDetail {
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
  items: OrderItem[]
}

function formatDateTime(iso?: string | null) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function OrderDetailPage() {
  const params = useParams()
  const router = useRouter()
  const orderId = params?.id as string
  const { addItem } = useCartStore()
  const { user, loading: authLoading } = useAuth({
    requireAuth: true,
    redirectTo: `/login?next=/orders/${orderId}`,
  })

  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [errorStatus, setErrorStatus] = useState<number | null>(null)

  useEffect(() => {
    if (!orderId || authLoading || !user) return
    const token = localStorage.getItem('token')

    fetch(`/api/orders/${orderId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) {
          setErrorStatus(res.status)
          return null
        }
        return res.json()
      })
      .then((data) => {
        if (data) setOrder(data)
      })
      .catch(() => {
        setErrorStatus(500)
      })
      .finally(() => setLoading(false))
  }, [orderId, authLoading, user])

  const handleConfirmCancel = async () => {
    const cleanReason = cancelReason.trim()
    if (!cleanReason) {
      toast.error('Please enter a reason for cancelling this order')
      return
    }
    setShowCancelModal(false)
    setActionLoading(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`/api/orders/${orderId}/customer-action`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'cancel', reason: cleanReason }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Action failed')
        return
      }
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              status: data.status,
              cancelledAt: data.cancelledAt,
              cancellationReason: data.cancellationReason,
            }
          : prev
      )
      setCancelReason('')
      toast.success('Order cancelled.')
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleReorder = () => {
    if (!order || !order.items) return
    let addedCount = 0
    for (const item of order.items) {
      addItem({
        id: item.productId,
        name: item.product?.name || 'Handcrafted Flora Item',
        price: item.priceAtTime,
        discountedPrice: item.priceAtTime,
        image: item.product?.images?.[0] || '/images/logo.png',
        quantity: item.quantity,
      })
      addedCount += item.quantity
    }
    toast.success(`Added ${addedCount} items back to your cart!`)
    router.push('/cart')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (errorStatus || !order) {
    return (
      <div className="min-h-screen bg-stone-50 pb-28">
        <Navbar />
        <main className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
          <h1 className="font-serif text-2xl font-bold text-stone-900">
            {errorStatus === 404 ? 'Order Not Found' : 'Access Restricted'}
          </h1>
          <Link
            href="/orders"
            className="inline-block bg-rose-600 hover:bg-rose-700 text-white px-6 py-2.5 rounded-full text-sm font-semibold"
          >
            Back to My Orders
          </Link>
        </main>
        <BottomNav />
      </div>
    )
  }

  const statusLower = order.status.toLowerCase()
  const steps = [
    { key: 'pending', label: 'Placed', time: order.createdAt, icon: Clock },
    { key: 'accepted', label: 'Accepted', time: order.acceptedAt, icon: CheckCircle2 },
    { key: 'out_for_delivery', label: 'Out for Delivery', time: order.dispatchedAt, icon: Truck },
    { key: 'delivered', label: 'Delivered', time: order.deliveredAt, icon: PackageCheck },
  ]

  let currentStepIdx = 0
  if (statusLower === 'accepted' || statusLower === 'paid') currentStepIdx = 1
  else if (statusLower === 'out_for_delivery' || statusLower === 'shipped') currentStepIdx = 2
  else if (statusLower === 'delivered') currentStepIdx = 3

  const canCancel = statusLower === 'pending' || statusLower === 'accepted'
  const canConfirmDelivery = statusLower === 'out_for_delivery'
  const subtotal = order.items.reduce((sum, i) => sum + i.priceAtTime * i.quantity, 0)
  const shippingCost = Number(order.shippingCost || 0)

  return (
    <div className="min-h-screen bg-stone-50 pb-28">
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/orders')}
            className="p-2 rounded-full bg-secondary hover:bg-secondary/80 transition-colors"
            aria-label="Back"
          >
            <ArrowLeft className="w-4 h-4 text-foreground" />
          </button>
          <div className="flex-1">
            <h1 className="font-serif text-2xl font-bold text-stone-900">
              Order #{order.id.slice(-8).toUpperCase()}
            </h1>
            <p className="text-xs text-stone-500 mt-0.5">
              Placed on {formatDateTime(order.createdAt)}
            </p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full border bg-stone-100 text-stone-800 border-stone-200 capitalize">
            {order.status.replace(/_/g, ' ')}
          </span>
        </div>

        {/* Rejection / Cancellation Notice */}
        {(statusLower === 'rejected' || order.paymentStatus === 'rejected') && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start gap-3 text-rose-800">
            <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold">Payment Rejected</p>
              <p className="text-xs mt-0.5">
                {order.paymentRejectionReason || 'Your payment could not be verified. Please contact us on WhatsApp.'}
              </p>
            </div>
          </div>
        )}

        {statusLower === 'cancelled' && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start gap-3 text-rose-800">
            <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold">Order Cancelled</p>
              {order.cancellationReason && (
                <p className="text-xs mt-0.5">Reason: {order.cancellationReason}</p>
              )}
            </div>
          </div>
        )}

        {/* 4-Stage Timeline */}
        {statusLower !== 'cancelled' && statusLower !== 'rejected' && (
          <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm">
            <h2 className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-6">
              Order Status
            </h2>
            <div className="grid grid-cols-4 gap-2 relative">
              {steps.map((s, idx) => {
                const isCompleted = idx <= currentStepIdx
                const isCurrent = idx === currentStepIdx
                const Icon = s.icon

                return (
                  <div key={s.key} className="flex flex-col items-center text-center relative z-10">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                        isCompleted
                          ? 'bg-rose-600 text-white shadow-sm'
                          : 'bg-stone-100 text-stone-400 border border-stone-200'
                      } ${isCurrent ? 'ring-4 ring-rose-100' : ''}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`text-xs mt-2 font-medium ${
                        isCompleted ? 'text-stone-900 font-semibold' : 'text-stone-400'
                      }`}
                    >
                      {s.label}
                    </span>
                    {s.time && (
                      <span className="text-[10px] text-stone-500 mt-0.5">
                        {formatDateTime(s.time)}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Customer Actions: Download Invoice / Cancel Order (read-only delivery status) */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href={`/orders/${order.id}/invoice`}
            className="flex-1 bg-white hover:bg-stone-50 text-stone-900 border border-stone-300 py-3 rounded-full font-semibold text-sm transition-all flex items-center justify-center gap-2"
          >
            <FileText className="w-4 h-4" />
            Download Invoice
          </Link>
          {canCancel && (
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => setShowCancelModal(true)}
              className="flex-1 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 py-3 rounded-full font-semibold text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <XCircle className="w-4 h-4" />
              Cancel Order
            </button>
          )}
        </div>

        {/* Items */}
        <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
          <h2 className="font-serif text-lg font-semibold text-stone-900">Items Ordered</h2>
          <div className="divide-y divide-stone-100">
            {order.items.map((item) => (
              <div key={item.id} className="py-4 flex items-center gap-4">
                <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-stone-100 shrink-0 border border-stone-200">
                  <Image
                    src={item.product?.images?.[0] || '/images/logo.png'}
                    alt={item.product?.name || 'Product'}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-stone-900 truncate">
                    {item.product?.name || 'Handcrafted Flora'}
                  </p>
                  <p className="text-xs text-stone-500 mt-1">
                    Qty: {item.quantity} × ₹{item.priceAtTime.toFixed(2)}
                  </p>
                </div>
                <p className="text-sm font-bold text-stone-900">
                  ₹{(item.quantity * item.priceAtTime).toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Price Summary */}
        <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-3">
          <h2 className="font-serif text-lg font-semibold text-stone-900">Payment Breakdown</h2>
          <div className="space-y-2 text-sm text-stone-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Shipping &amp; Handling</span>
              <span>₹{shippingCost.toFixed(2)}</span>
            </div>
            <div className="border-t border-stone-200 pt-3 flex justify-between font-bold text-base text-stone-900">
              <span>Total Paid</span>
              <span className="text-rose-600">₹{order.totalAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Address */}
        <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm flex items-start gap-3">
          <MapPin className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-sm space-y-0.5">
            <h3 className="font-semibold text-stone-900">Delivery Address</h3>
            <p className="text-stone-600">{order.addressLine}</p>
            <p className="text-stone-600">
              {order.city}
              {order.state ? `, ${order.state}` : ''}, PIN {order.pincode}
            </p>
          </div>
        </div>

        <button
          onClick={handleReorder}
          className="w-full bg-rose-600 hover:bg-rose-700 text-white py-3.5 rounded-full font-semibold text-sm transition-all shadow-md flex items-center justify-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Reorder All Items
        </button>
      </main>

      <BottomNav />

      {/* Styled Cancel Order Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-md w-full shadow-2xl p-6 space-y-4">
            <div>
              <h3 className="font-serif text-lg font-bold text-stone-900">Cancel Order</h3>
              <p className="text-xs text-stone-500 mt-1">
                Please share a short reason for cancelling. This cannot be undone once confirmed.
              </p>
            </div>
            <textarea
              rows={4}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g. Ordered by mistake / Need to change delivery address"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none"
              autoFocus
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="px-4 py-2 rounded-lg border border-stone-300 text-sm text-stone-700 hover:bg-stone-50"
              >
                Keep Order
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
