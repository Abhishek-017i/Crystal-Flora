import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { calculateSpeedPostRate } from '@/lib/speedpost'

interface EstimateItem {
  productId: string
  quantity: number
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const pincode = String(body?.pincode || '').trim()
    const items: EstimateItem[] = Array.isArray(body?.items) ? body.items : []

    if (!/^\d{6}$/.test(pincode)) {
      return NextResponse.json(
        { error: 'Please enter a valid 6-digit Indian pincode' },
        { status: 400 }
      )
    }

    let totalWeightGrams = 0

    if (items.length > 0) {
      const productIds = items.map((i) => String(i.productId))
      const products = await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, weightGrams: true, volumetricWeightGrams: true },
      })

      for (const item of items) {
        const qty = Math.max(1, Math.floor(Number(item.quantity) || 1))
        const product = products.find((p) => p.id === item.productId)
        const billable = Math.max(product?.weightGrams ?? 0, product?.volumetricWeightGrams ?? 0)
        const weight = billable > 0 ? billable : 200
        totalWeightGrams += weight * qty
      }
    } else {
      totalWeightGrams = 200
    }

    const estimate = calculateSpeedPostRate(totalWeightGrams, pincode)

    // Optional free pincode lookup for city/state auto-fill
    let city = ''
    let state = ''
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`, {
        signal: AbortSignal.timeout(4000),
      })
      if (res.ok) {
        const data = await res.json()
        const po = data?.[0]?.PostOffice?.[0]
        if (po) {
          city = po.District || po.Block || po.Name || ''
          state = po.State || ''
        }
      }
    } catch {
      // Non-blocking: shipping estimate still works if external lookup fails
    }

    return NextResponse.json({
      ...estimate,
      city,
      state,
      pincode,
    })
  } catch {
    return NextResponse.json(
      { error: 'Failed to estimate shipping cost' },
      { status: 500 }
    )
  }
}
