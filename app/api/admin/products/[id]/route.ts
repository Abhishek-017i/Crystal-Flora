import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { isAdmin } from '@/lib/auth'

function calcVolumetricGrams(l?: number | null, b?: number | null, h?: number | null) {
  if (!l || !b || !h || l <= 0 || b <= 0 || h <= 0) return 0
  return Math.round((l * b * h) / 5)
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = isAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()

    const updateData: Record<string, any> = {}
    if (body.name !== undefined) updateData.name = String(body.name).trim()
    if (body.description !== undefined) updateData.description = body.description ? String(body.description).trim() : ''
    if (body.price !== undefined) updateData.price = Number(body.price)
    if (body.discountedPrice !== undefined) updateData.discountedPrice = body.discountedPrice ? Number(body.discountedPrice) : null
    if (body.stock !== undefined) {
      const s = Math.max(0, Number(body.stock) || 0)
      updateData.stock = s
      updateData.isInStock = s > 0
    }
    if (body.categoryId !== undefined) updateData.categoryId = String(body.categoryId)
    if (body.images !== undefined && Array.isArray(body.images)) updateData.images = body.images
    if (body.isHighlighted !== undefined) updateData.isHighlighted = Boolean(body.isHighlighted)
    if (body.weightGrams !== undefined) {
      updateData.weightGrams = Math.max(0, Math.round(Number(body.weightGrams) || 0))
    }

    if (
      body.lengthCm !== undefined ||
      body.breadthCm !== undefined ||
      body.heightCm !== undefined
    ) {
      const existing = await prisma.product.findUnique({
        where: { id },
        select: { lengthCm: true, breadthCm: true, heightCm: true },
      })
      const l = body.lengthCm !== undefined ? (body.lengthCm ? Number(body.lengthCm) : null) : existing?.lengthCm ?? null
      const b = body.breadthCm !== undefined ? (body.breadthCm ? Number(body.breadthCm) : null) : existing?.breadthCm ?? null
      const h = body.heightCm !== undefined ? (body.heightCm ? Number(body.heightCm) : null) : existing?.heightCm ?? null
      updateData.lengthCm = l
      updateData.breadthCm = b
      updateData.heightCm = h
      updateData.volumetricWeightGrams = calcVolumetricGrams(l, b, h)
    }

    const product = await prisma.product.update({
      where: { id },
      data: updateData,
      include: {
        category: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json(product)
  } catch (error: any) {
    if (error?.code === 'P2025') {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }
    return NextResponse.json(
      { error: error?.message || 'Failed to update product' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = isAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    await prisma.product.delete({ where: { id } })
    return NextResponse.json({ message: 'Product deleted' })
  } catch (error: any) {
    if (error?.code === 'P2003') {
      return NextResponse.json(
        {
          error: 'FOREIGN_KEY_VIOLATION',
          message: 'Cannot delete product because it has existing orders, reviews, or wishlists.',
        },
        { status: 409 }
      )
    }
    if (error?.code === 'P2025') {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }
    return NextResponse.json(
      { error: error?.message || 'Failed to delete product' },
      { status: 500 }
    )
  }
}
