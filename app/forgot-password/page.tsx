'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, Loader2, MailCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return

    setLoading(true)
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to send reset link')
        return
      }
      setSent(true)
      toast.success('Reset link sent! Check your email.')
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-background flex flex-col items-center px-6 py-12">
      <div className="w-full max-w-sm flex flex-col items-center mb-8">
        <Link href="/" className="flex flex-col items-center">
          <div className="relative w-24 h-24 mb-3 rounded-full bg-white p-1 shadow-md ring-2 ring-primary/25">
            <Image
              src="/images/logo-hd.png"
              alt="Crystal Flora"
              width={96}
              height={96}
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <h1
            className="text-foreground text-center leading-tight"
            style={{
              fontFamily: 'var(--font-allura), cursive',
              fontSize: 'clamp(42px, 9vw, 56px)',
              fontWeight: 400,
            }}
          >
            Crystal Flora
          </h1>
        </Link>
      </div>

      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <h2 className="font-serif text-2xl text-foreground">Forgot password?</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Enter your email and we&apos;ll send you a link to reset your password.
          </p>
        </div>

        {sent ? (
          <div className="bg-secondary/60 border border-border rounded-2xl p-6 text-center space-y-3">
            <MailCheck className="w-10 h-10 text-primary mx-auto" />
            <p className="text-sm font-medium text-foreground">Check your inbox</p>
            <p className="text-xs text-muted-foreground">
              If an account exists for <strong>{email}</strong>, we&apos;ve sent a password reset link (valid for 15 minutes).
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12 bg-input border-border rounded-xl px-4 text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-primary focus:border-transparent"
              required
            />
            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-medium text-base"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                'Send Reset Link'
              )}
            </Button>
          </form>
        )}

        <div className="text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Login
          </Link>
        </div>
      </div>
    </main>
  )
}
