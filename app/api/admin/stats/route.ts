import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { isAdmin } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const admin = isAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Run sequentially to avoid exhausting Supabase session-mode pooler (max 15 clients)
    const totalOrders = await prisma.order.count()
    const revenueAgg = await prisma.order.aggregate({
      where: { status: { in: ['out_for_delivery', 'delivered'] } },
      _sum: { totalAmount: true },
    })
    const pendingOrders = await prisma.order.count({
      where: { status: 'pending' },
    })
    const lowStockCount = await prisma.product.count({
      where: { stock: { lt: 5 } },
    })
    const productCount = await prisma.product.count()
    const orderItems = await prisma.orderItem.findMany({
      where: {
        order: {
          status: { in: ['accepted', 'out_for_delivery', 'delivered'] },
        },
      },
      select: {
        productId: true,
        quantity: true,
        priceAtTime: true,
        product: {
          select: {
            name: true,
            stock: true,
            price: true,
            category: { select: { name: true } },
          },
        },
      },
    })

    const productMap = new Map<
      string,
      {
        productId: string
        productName: string
        categoryName: string
        sellerName: string
        currentStock: number
        price: number
        unitsSold: number
        revenue: number
      }
    >()

    for (const item of orderItems) {
      const existing = productMap.get(item.productId)
      const lineRevenue = Number(item.priceAtTime) * item.quantity
      if (existing) {
        existing.unitsSold += item.quantity
        existing.revenue += lineRevenue
      } else {
        productMap.set(item.productId, {
          productId: item.productId,
          productName: item.product?.name ?? 'Product',
          categoryName: item.product?.category?.name ?? 'Uncategorized',
          sellerName: 'Crystal Flora',
          currentStock: item.product?.stock ?? 0,
          price: Number(item.product?.price ?? 0),
          unitsSold: item.quantity,
          revenue: lineRevenue,
        })
      }
    }

    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8)

    return NextResponse.json({
      totalOrders,
      totalRevenue: Number(revenueAgg._sum.totalAmount ?? 0),
      pendingOrders,
      sellerCount: 1,
      productCount,
      lowStockCount,
      topProducts,
    })
  } catch (error) {
    console.error('[ADMIN STATS ERROR]:', error)
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    )
  }
}
