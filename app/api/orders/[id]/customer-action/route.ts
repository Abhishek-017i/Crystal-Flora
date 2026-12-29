import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUser } from '@/lib/auth'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = getUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const { action, reason } = body as {
      action?: 'confirm_delivered' | 'cancel'
      reason?: string
    }

    const order = await prisma.order.findUnique({ where: { id } })
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    if (order.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const now = new Date()

    if (action === 'confirm_delivered') {
      if (order.status !== 'out_for_delivery') {
        return NextResponse.json(
          { error: 'Order can only be marked delivered once it is out for delivery.' },
          { status: 400 }
        )
      }
      const updated = await prisma.order.update({
        where: { id },
        data: { status: 'delivered', deliveredAt: now },
      })
      return NextResponse.json(updated)
    }

    if (action === 'cancel') {
      if (order.status === 'out_for_delivery' || order.status === 'delivered') {
        return NextResponse.json(
          { error: 'Orders cannot be cancelled once dispatched for delivery.' },
          { status: 400 }
        )
      }
      if (order.status === 'cancelled') {
        return NextResponse.json({ error: 'Order is already cancelled.' }, { status: 400 })
      }
      const cleanReason = (reason || '').trim()
      if (!cleanReason) {
        return NextResponse.json(
          { error: 'Please provide a reason for cancelling this order.' },
          { status: 400 }
        )
      }
      const updated = await prisma.order.update({
        where: { id },
        data: {
          status: 'cancelled',
          cancelledAt: now,
          cancellationReason: cleanReason,
        },
      })
      return NextResponse.json(updated)
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch {
    return NextResponse.json(
      { error: 'Failed to update order' },
      { status: 500 }
    )
  }
}
