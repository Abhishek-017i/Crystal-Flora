'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Search, Loader2, RefreshCw, CheckCircle, AlertCircle, FileText } from 'lucide-react'
import { StatusBadge } from '@/components/ui/status-badge'

interface OrderItem {
  id: string
  quantity: number
  priceAtTime: number
  product?: {
    id: string
    name: string
    images: string[]
  }
}

interface Order {
  id: string
  userId: string
  totalAmount: number
  shippingCost?: number
  status: string
  paymentStatus?: string
  transactionId?: string | null
  paymentScreenshot?: string | null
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
    id: string
    name: string
    email: string
    phone?: string
  }
  items: OrderItem[]
}

const ORDER_STATUSES = [
  'pending',
  'accepted',
  'rejected',
  'out_for_delivery',
  'delivered',
  'cancelled',
]

function formatStatusLabel(status: string) {
  return status
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

function formatDateTime(iso?: string | null) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [rejectModal, setRejectModal] = useState<{
    orderId: string
    mode: 'verify' | 'status'
  } | null>(null)
  const [rejectReason, setRejectReason] = useState('Payment could not be verified')

  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 3000)
  }

  const fetchOrders = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
      const res = await fetch('/api/admin/orders', {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      })
      if (!res.ok) {
        if (res.status === 401) throw new Error('Unauthorized: Admin login required')
        throw new Error('Failed to load orders')
      }
      const data = await res.json()
      setOrders(data)
    } catch (err: any) {
      setError(err?.message || 'Error loading orders')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  const submitStatusChange = async (orderId: string, newStatus: string, reason = '') => {
    setUpdatingOrderId(orderId)
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
      const res = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ orderId, status: newStatus, reason }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Failed to update status')
      }
      const updated = await res.json()
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: updated.status,
                paymentStatus: updated.paymentStatus,
                paymentRejectionReason: updated.paymentRejectionReason,
                acceptedAt: updated.acceptedAt,
                dispatchedAt: updated.dispatchedAt,
                deliveredAt: updated.deliveredAt,
                cancelledAt: updated.cancelledAt,
              }
            : o
        )
      )
      showToast(`Order status updated to "${formatStatusLabel(newStatus)}"`)
    } catch (err: any) {
      showToast(err?.message || 'Failed to update order status')
    } finally {
      setUpdatingOrderId(null)
    }
  }

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    if (newStatus === 'rejected') {
      setRejectReason('Payment could not be verified')
      setRejectModal({ orderId, mode: 'status' })
      return
    }
    await submitStatusChange(orderId, newStatus)
  }

  const submitVerifyPayment = async (orderId: string, action: 'approve' | 'reject', reason = '') => {
    setUpdatingOrderId(orderId)
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
      const res = await fetch('/api/admin/orders/verify-payment', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ orderId, action, reason }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Failed to verify payment')
      }
      const updated = await res.json()
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                paymentStatus: updated.paymentStatus,
                status: updated.status,
                paymentRejectionReason: updated.paymentRejectionReason,
                acceptedAt: updated.acceptedAt,
              }
            : o
        )
      )
      showToast(action === 'approve' ? 'Payment verified & order accepted!' : 'Payment rejected')
    } catch (err: any) {
      showToast(err?.message || 'Verification failed')
    } finally {
      setUpdatingOrderId(null)
    }
  }

  const handleVerifyPayment = async (orderId: string, action: 'approve' | 'reject') => {
    if (action === 'reject') {
      setRejectReason('Payment could not be verified')
      setRejectModal({ orderId, mode: 'verify' })
      return
    }
    await submitVerifyPayment(orderId, 'approve')
  }

  const handleConfirmRejectModal = async () => {
    if (!rejectModal) return
    const { orderId, mode } = rejectModal
    const cleanReason = rejectReason.trim() || 'Payment could not be verified'
    setRejectModal(null)
    if (mode === 'verify') {
      await submitVerifyPayment(orderId, 'reject', cleanReason)
    } else {
      await submitStatusChange(orderId, 'rejected', cleanReason)
    }
  }

  const filteredOrders = orders.filter((order) => {
    const q = searchTerm.toLowerCase()
    const matchesSearch =
      order.id.toLowerCase().includes(q) ||
      order.user?.name?.toLowerCase().includes(q) ||
      order.user?.email?.toLowerCase().includes(q) ||
      order.transactionId?.toLowerCase().includes(q) ||
      order.pincode?.toLowerCase().includes(q) ||
      order.items?.some((i) => i.product?.name?.toLowerCase().includes(q))

    const matchesStatus =
      selectedStatus === 'all' ||
      (selectedStatus === 'pending_verification'
        ? order.paymentStatus === 'submitted' && order.status === 'pending'
        : order.status.toLowerCase() === selectedStatus.toLowerCase())

    return matchesSearch && matchesStatus
  })

  return (
    <div className="p-4 md:p-8 pt-20 md:pt-8 space-y-6">
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-lg shadow-lg flex items-center gap-2 text-sm font-medium">
          <CheckCircle className="w-4 h-4" />
          {toastMessage}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Orders Management</h1>
          <p className="text-muted-foreground mt-1">
            Review UPI payments, track dispatches, and view order details
          </p>
        </div>
        <button
          onClick={fetchOrders}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-card text-foreground hover:bg-muted text-sm font-medium transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="bg-card border border-border rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-center justify-between shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <input
            type="text"
            placeholder="Search ID, customer, UTR, pincode..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
            Filter:
          </span>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">All Orders ({orders.length})</option>
            <option value="pending_verification">
              Pending Verification ({orders.filter((o) => o.paymentStatus === 'submitted' && o.status === 'pending').length})
            </option>
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {formatStatusLabel(st)} ({orders.filter((o) => o.status.toLowerCase() === st).length})
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-card border border-border rounded-xl p-16 flex flex-col items-center justify-center text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin text-primary mb-3" />
          <p>Loading live orders...</p>
        </div>
      ) : error ? (
        <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-8 text-center text-destructive flex flex-col items-center gap-2">
          <AlertCircle className="w-8 h-8" />
          <p className="font-semibold">{error}</p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase tracking-wider text-xs font-semibold">
                <tr>
                  <th className="px-4 py-3.5">Order ID</th>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Items</th>
                  <th className="px-4 py-3.5">Date &amp; Time</th>
                  <th className="px-4 py-3.5">Shipping</th>
                  <th className="px-4 py-3.5">Total</th>
                  <th className="px-4 py-3.5">UPI Proof</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Update Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-6 py-12 text-center text-muted-foreground">
                      No orders found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-muted/30 transition-colors align-top">
                      {/* 1. Order ID + Invoice link */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="font-mono font-semibold text-foreground text-xs">
                          #{order.id.slice(0, 8)}
                        </div>
                        <Link
                          href={`/orders/${order.id}/invoice`}
                          className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline mt-1"
                        >
                          <FileText className="w-3 h-3" />
                          Invoice
                        </Link>
                      </td>

                      {/* 2. Customer */}
                      <td className="px-4 py-4">
                        <div className="font-medium text-foreground">
                          {order.user?.name || 'Guest Buyer'}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {order.user?.email || 'No email'}
                        </div>
                      </td>

                      {/* 3. Items line-by-line with quantity */}
                      <td className="px-4 py-4 text-xs text-foreground min-w-[180px]">
                        {order.items?.length > 0 ? (
                          <ul className="space-y-1">
                            {order.items.map((i) => (
                              <li key={i.id} className="flex items-start justify-between gap-2">
                                <span>{i.product?.name || 'Product'}</span>
                                <span className="font-semibold text-muted-foreground shrink-0">
                                  × {i.quantity}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-muted-foreground">0 items</span>
                        )}
                      </td>

                      {/* 4. Date & Time */}
                      <td className="px-4 py-4 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDateTime(order.createdAt)}
                      </td>

                      {/* 5. Pincode, City, State */}
                      <td className="px-4 py-4 text-xs text-foreground whitespace-nowrap">
                        <div className="font-mono font-semibold">{order.pincode}</div>
                        <div className="text-muted-foreground">
                          {order.city}
                          {order.state ? `, ${order.state}` : ''}
                        </div>
                      </td>

                      {/* 6. Total */}
                      <td className="px-4 py-4 font-semibold text-foreground whitespace-nowrap">
                        ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                        {typeof order.shippingCost === 'number' && order.shippingCost > 0 && (
                          <div className="text-[11px] font-normal text-muted-foreground">
                            incl. ₹{order.shippingCost} Shipping &amp; Handling
                          </div>
                        )}
                      </td>

                      {/* 7. UPI Proof */}
                      <td className="px-4 py-4 text-xs min-w-[150px]">
                        {order.transactionId ? (
                          <div className="space-y-1.5">
                            <div className="font-mono text-[11px] text-foreground">
                              UTR: {order.transactionId}
                            </div>
                            {order.paymentScreenshot && (
                              <a
                                href={order.paymentScreenshot}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-block text-primary underline text-[11px]"
                              >
                                View Screenshot
                              </a>
                            )}
                            {order.paymentStatus === 'submitted' && order.status === 'pending' && (
                              <div className="flex items-center gap-1.5 pt-1">
                                <button
                                  type="button"
                                  disabled={updatingOrderId === order.id}
                                  onClick={() => handleVerifyPayment(order.id, 'approve')}
                                  className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-semibold hover:bg-emerald-700 disabled:opacity-50"
                                >
                                  Verify
                                </button>
                                <button
                                  type="button"
                                  disabled={updatingOrderId === order.id}
                                  onClick={() => handleVerifyPayment(order.id, 'reject')}
                                  className="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-semibold hover:bg-rose-700 disabled:opacity-50"
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                            {order.paymentStatus === 'verified' && (
                              <div className="text-[10px] font-semibold text-emerald-700">Verified</div>
                            )}
                            {order.paymentStatus === 'rejected' && (
                              <div className="text-[10px] font-semibold text-rose-600">
                                Rejected{order.paymentRejectionReason ? `: ${order.paymentRejectionReason}` : ''}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      {/* 8. Status + rejection/cancel reason */}
                      <td className="px-4 py-4">
                        <StatusBadge status={order.status} />
                        {order.status === 'cancelled' && order.cancellationReason && (
                          <p className="text-[10px] text-rose-600 mt-1 max-w-[140px]">
                            Reason: {order.cancellationReason}
                          </p>
                        )}
                      </td>

                      {/* 9. Update Status */}
                      <td className="px-4 py-4">
                        <div className="relative inline-block">
                          <select
                            disabled={updatingOrderId === order.id}
                            value={order.status.toLowerCase()}
                            onChange={(e) => handleStatusChange(order.id, e.target.value)}
                            className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground hover:bg-muted cursor-pointer disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-primary"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {formatStatusLabel(st)}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Styled Rejection Reason Modal */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl max-w-md w-full shadow-2xl p-6 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-foreground">Reject Payment</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Write a clear message for the customer explaining why the payment could not be verified.
              </p>
            </div>
            <textarea
              rows={4}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. UTR number not found in bank statement, please check and contact us on WhatsApp."
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none"
              autoFocus
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRejectModal(null)}
                className="px-4 py-2 rounded-lg border border-border text-sm text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRejectModal}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
