import { NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const token = String(body?.token || '').trim()
    const password = String(body?.password || '')

    if (!token) {
      return NextResponse.json({ error: 'Reset token is missing' }, { status: 400 })
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      )
    }

    // Decode payload first to find the user and construct the one-time verification secret
    const decoded = jwt.decode(token) as { id?: string; email?: string } | null
    if (!decoded?.id) {
      return NextResponse.json({ error: 'Invalid or expired reset link' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.id } })
    if (!user) {
      return NextResponse.json({ error: 'Invalid or expired reset link' }, { status: 400 })
    }

    // Verify signature using JWT_SECRET + current passwordHash (invalidates automatically after reset)
    const secret = `${process.env.JWT_SECRET!}${user.passwordHash}`
    try {
      jwt.verify(token, secret)
    } catch {
      return NextResponse.json(
        { error: 'This reset link has expired or has already been used.' },
        { status: 400 }
      )
    }

    const newHash = await bcrypt.hash(password, 10)
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    })

    return NextResponse.json({ message: 'Password updated successfully! You can now log in.' })
  } catch {
    return NextResponse.json(
      { error: 'Failed to reset password' },
      { status: 500 }
    )
  }
}
