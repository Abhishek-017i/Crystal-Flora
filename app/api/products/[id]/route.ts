import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        reviews: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      }
    })

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      )
    }

    const categoryProducts = await prisma.product.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: product.id },
        isInStock: true,
      },
      select: {
        id: true,
        name: true,
        images: true,
        price: true,
        discountedPrice: true,
      },
    })

    // Fisher-Yates shuffle to return up to 12 random products from the same category
    for (let i = categoryProducts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[categoryProducts[i], categoryProducts[j]] = [categoryProducts[j], categoryProducts[i]]
    }

    return NextResponse.json({
      ...product,
      relatedProducts: categoryProducts.slice(0, 12),
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch product' },
      { status: 500 }
    )
  }
}