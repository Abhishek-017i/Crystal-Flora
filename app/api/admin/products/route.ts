import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { isAdmin } from '@/lib/auth'

function calcVolumetricGrams(l?: number | null, b?: number | null, h?: number | null) {
  if (!l || !b || !h || l <= 0 || b <= 0 || h <= 0) return 0
  return Math.round((l * b * h) / 5)
}

export async function GET(request: Request) {
  try {
    const admin = isAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const products = await prisma.product.findMany({
      include: {
        category: { select: { id: true, name: true } },
        reviews: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            rating: true,
            text: true,
            createdAt: true,
            user: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(products)
  } catch {
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const admin = isAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      name,
      description,
      price,
      discountedPrice,
      stock = 10,
      categoryId,
      images = [],
      isHighlighted = false,
      weightGrams = 0,
      lengthCm = null,
      breadthCm = null,
      heightCm = null,
    } = body

    if (!name || price === undefined || !categoryId) {
      return NextResponse.json(
        { error: 'Name, price, and category are required' },
        { status: 400 }
      )
    }

    // Auto-assign the single default store seller behind the scenes
    let seller = await prisma.seller.findFirst({ orderBy: { createdAt: 'asc' } })
    if (!seller) {
      seller = await prisma.seller.create({
        data: { name: 'Crystal Flora', email: 'seller@crystalflora.in' },
      })
    }

    const l = lengthCm ? Number(lengthCm) : null
    const b = breadthCm ? Number(breadthCm) : null
    const h = heightCm ? Number(heightCm) : null
    const volumetricWeightGrams = calcVolumetricGrams(l, b, h)
    const parsedStock = Math.max(0, Number(stock) || 0)

    const product = await prisma.product.create({
      data: {
        name: String(name).trim(),
        description: description ? String(description).trim() : '',
        price: Number(price),
        discountedPrice: discountedPrice ? Number(discountedPrice) : null,
        stock: parsedStock,
        isInStock: parsedStock > 0,
        categoryId: String(categoryId),
        sellerId: seller.id,
        images: Array.isArray(images) ? images : [],
        isHighlighted: Boolean(isHighlighted),
        weightGrams: Math.max(0, Math.round(Number(weightGrams) || 0)),
        lengthCm: l,
        breadthCm: b,
        heightCm: h,
        volumetricWeightGrams,
      },
      include: {
        category: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json(product, { status: 201 })
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to create product' },
      { status: 500 }
    )
  }
}
