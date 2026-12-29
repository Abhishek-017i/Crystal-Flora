import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { isAdmin } from '@/lib/auth'

export async function PATCH(request: Request) {
  try {
    const admin = isAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { orderId, action, reason } = body as {
      orderId?: string
      action?: 'approve' | 'reject'
      reason?: string
    }

    if (!orderId || (action !== 'approve' && action !== 'reject')) {
      return NextResponse.json(
        { error: 'orderId and action ("approve" | "reject") are required' },
        { status: 400 }
      )
    }

    const existing = await prisma.order.findUnique({ where: { id: orderId } })
    if (!existing) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    const now = new Date()
    const updated =
      action === 'approve'
        ? await prisma.order.update({
            where: { id: orderId },
            data: {
              paymentStatus: 'verified',
              status: 'accepted',
              paymentRejectionReason: null,
              verifiedAt: now,
              acceptedAt: existing.acceptedAt ?? now,
            },
          })
        : await prisma.order.update({
            where: { id: orderId },
            data: {
              paymentStatus: 'rejected',
              status: 'rejected',
              paymentRejectionReason: (reason || 'Payment could not be verified').trim(),
            },
          })

    return NextResponse.json(updated)
  } catch {
    return NextResponse.json(
      { error: 'Failed to verify payment' },
      { status: 500 }
    )
  }
}
