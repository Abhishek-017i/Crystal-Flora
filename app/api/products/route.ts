import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search')
    const category = searchParams.get('category')
    const maxPriceParam = searchParams.get('maxPrice')
    const maxPrice = maxPriceParam ? Number(maxPriceParam) : null

    const products = await prisma.product.findMany({
      where: {
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } }
          ]
        }),
        ...(category && {
          category: {
            slug: { contains: category, mode: 'insensitive' }
          }
        }),
        ...(maxPrice !== null && !Number.isNaN(maxPrice) && maxPrice > 0 && {
          OR: [
            { discountedPrice: { lte: maxPrice } },
            { AND: [{ discountedPrice: null }, { price: { lte: maxPrice } }] }
          ]
        }),
        isInStock: true
      },
      include: {
        category: true,
      },
      orderBy: {
        createdAt: 'desc'
      }
    })
    return NextResponse.json(products)
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    )
  }
}