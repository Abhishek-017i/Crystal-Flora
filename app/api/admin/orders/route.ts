import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { isAdmin } from '@/lib/auth'

const ALLOWED_STATUSES = [
  'pending',
  'accepted',
  'rejected',
  'out_for_delivery',
  'delivered',
  'cancelled',
]

export async function GET(request: Request) {
  try {
    const admin = isAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const orders = await prisma.order.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                images: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(orders)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = isAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { orderId, status, reason } = body as {
      orderId?: string
      status?: string
      reason?: string
    }

    if (!orderId || !status) {
      return NextResponse.json({ error: 'orderId and status are required' }, { status: 400 })
    }

    const normalizedStatus = status.toLowerCase()
    if (!ALLOWED_STATUSES.includes(normalizedStatus)) {
      return NextResponse.json(
        { error: `Invalid status. Allowed: ${ALLOWED_STATUSES.join(', ')}` },
        { status: 400 }
      )
    }

    const existing = await prisma.order.findUnique({ where: { id: orderId } })
    if (!existing) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    const now = new Date()
    const data: Record<string, any> = { status: normalizedStatus }
    if (normalizedStatus === 'accepted') {
      data.acceptedAt = existing.acceptedAt ?? now
      data.verifiedAt = existing.verifiedAt ?? now
      data.paymentStatus = 'verified'
      data.paymentRejectionReason = null
    } else if (normalizedStatus === 'rejected') {
      data.paymentStatus = 'rejected'
      data.paymentRejectionReason = (reason || existing.paymentRejectionReason || 'Payment could not be verified').trim()
    } else if (normalizedStatus === 'out_for_delivery') {
      data.acceptedAt = existing.acceptedAt ?? now
      data.verifiedAt = existing.verifiedAt ?? now
      data.paymentStatus = 'verified'
      data.paymentRejectionReason = null
      data.dispatchedAt = existing.dispatchedAt ?? now
    } else if (normalizedStatus === 'delivered') {
      data.acceptedAt = existing.acceptedAt ?? now
      data.verifiedAt = existing.verifiedAt ?? now
      data.dispatchedAt = existing.dispatchedAt ?? now
      data.deliveredAt = existing.deliveredAt ?? now
    } else if (normalizedStatus === 'cancelled') {
      data.cancelledAt = existing.cancelledAt ?? now
      if (reason) data.cancellationReason = String(reason).trim()
    }

    const order = await prisma.order.update({
      where: { id: orderId },
      data,
    })

    return NextResponse.json(order)
  } catch {
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 })
  }
}
