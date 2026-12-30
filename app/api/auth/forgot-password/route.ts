import { NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'
import nodemailer from 'nodemailer'
import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const email = String(body?.email || '').trim().toLowerCase()

    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { error: 'Please enter a valid email address' },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({ where: { email } })

    // Always return success to prevent email enumeration
    const genericResponse = NextResponse.json({
      message: 'If an account exists with that email, a password reset link has been sent.',
    })

    if (!user) {
      return genericResponse
    }

    const secret = `${process.env.JWT_SECRET!}${user.passwordHash}`
    const token = jwt.sign({ id: user.id, email: user.email }, secret, {
      expiresIn: '15m',
    })

    const baseUrl =
      process.env.NEXTAUTH_URL ||
      request.headers.get('origin') ||
      'http://localhost:3000'
    const resetLink = `${baseUrl.replace(/\/$/, '')}/reset-password?token=${encodeURIComponent(token)}`

    const smtpUser = process.env.SMTP_USER
    const smtpPass = process.env.SMTP_PASS
    const fromName = process.env.SMTP_FROM_NAME || 'Crystal Flora'

    if (smtpUser && smtpPass) {
      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
        })

        await transporter.sendMail({
          from: `"${fromName}" <${smtpUser}>`,
          to: user.email,
          subject: 'Reset your Crystal Flora password',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #f0e4e1; border-radius: 16px;">
              <h2 style="color: #c27881; margin: 0 0 8px;">Crystal Flora</h2>
              <p style="color: #555; font-size: 14px;">Hi ${user.name || 'there'},</p>
              <p style="color: #555; font-size: 14px; line-height: 1.5;">
                We received a request to reset your password. Click the button below to choose a new password. This link expires in <strong>15 minutes</strong>.
              </p>
              <div style="margin: 24px 0; text-align: center;">
                <a href="${resetLink}" style="background: #c27881; color: #fff; padding: 12px 28px; border-radius: 999px; text-decoration: none; font-weight: 600; font-size: 14px; display: inline-block;">
                  Reset Password
                </a>
              </div>
              <p style="color: #888; font-size: 12px;">
                If you didn't request this, you can safely ignore this email.
              </p>
            </div>
          `,
        })
      } catch (mailError) {
        console.error('[SMTP ERROR]:', mailError)
      }
    } else {
      // Helpful dev fallback when SMTP_USER / SMTP_PASS are not configured yet
      console.log('\n[DEV PASSWORD RESET LINK]:', resetLink, '\n')
    }

    return genericResponse
  } catch {
    return NextResponse.json(
      { error: 'Unable to process request right now' },
      { status: 500 }
    )
  }
}
