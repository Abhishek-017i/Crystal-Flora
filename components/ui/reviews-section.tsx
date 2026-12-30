'use client'

import { useState } from 'react'
import { BadgeCheck, PenLine, Star, X } from 'lucide-react'
import { toast } from 'sonner'
import { StarRating } from './star-rating'

interface ReviewItem {
  id: string
  rating: number
  text: string
  username?: string
  user?: { id?: string; name?: string | null } | null
  verified?: boolean
  createdAt?: string
}

function ReviewCard({ review }: { review: ReviewItem }) {
  const author = review.user?.name || review.username || 'Customer'
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-full bg-secondary font-serif text-sm font-semibold text-primary">
            {author.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">{author}</p>
            <StarRating rating={review.rating} size={14} />
          </div>
        </div>
        {review.verified && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700">
            <BadgeCheck size={12} />
            Verified
          </span>
        )}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{review.text}</p>
    </div>
  )
}

function RatingBars({ reviews }: { reviews: ReviewItem[] }) {
  const total = reviews.length
  const counts = [5, 4, 3, 2, 1].map(
    (star) => reviews.filter((r) => Math.round(r.rating) === star).length,
  )

  return (
    <div className="flex flex-col gap-2">
      {[5, 4, 3, 2, 1].map((star, idx) => {
        const pct = total ? (counts[idx] / total) * 100 : 0
        return (
          <div key={star} className="flex items-center gap-2">
            <span className="w-3 text-xs font-medium text-foreground">{star}</span>
            <Star size={12} className="text-amber-400 shrink-0" fill="currentColor" />
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-amber-100/70">
              <div
                className="h-full rounded-full bg-amber-400 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="w-6 text-right text-xs text-muted-foreground">{counts[idx]}</span>
          </div>
        )
      })}
    </div>
  )
}

export function ReviewsSection({
  productId,
  reviews,
  averageRating,
  onReviewAdded,
}: {
  productId: string
  reviews: ReviewItem[]
  averageRating: number
  onReviewAdded?: (review: ReviewItem) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [rating, setRating] = useState(5)
  const [text, setText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const visible = expanded ? reviews : reviews.slice(0, 4)

  const handleOpenForm = () => {
    const token = localStorage.getItem('token')
    if (!token) {
      toast.error('Please sign in to write a review')
      window.location.href = `/login?next=/products/${productId}`
      return
    }
    setShowForm((prev) => !prev)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim()) {
      toast.error('Please write a short review')
      return
    }
    const token = localStorage.getItem('token')
    if (!token) {
      toast.error('Please sign in to write a review')
      window.location.href = `/login?next=/products/${productId}`
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId,
          rating,
          text: text.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data?.error || 'Could not submit review')
        return
      }
      toast.success('Thank you for your review!')
      onReviewAdded?.(data)
      setText('')
      setRating(5)
      setShowForm(false)
    } catch {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section id="reviews" className="scroll-mt-20 px-4 py-6">
      <h2 className="font-serif text-2xl font-bold text-foreground">Customer Reviews</h2>

      <div className="mt-4 flex items-center gap-5 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex flex-col items-center min-w-[78px]">
          <span className="font-serif text-4xl font-bold text-foreground">
            {averageRating.toFixed(1)}
          </span>
          <StarRating rating={averageRating} size={14} className="mt-1" />
          <span className="mt-1 text-xs text-muted-foreground">
            {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
          </span>
        </div>
        <div className="flex-1">
          <RatingBars reviews={reviews} />
        </div>
      </div>

      {reviews.length > 0 && (
        <div className="mt-4 flex flex-col gap-3">
          {visible.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </div>
      )}

      {reviews.length > 4 && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-4 w-full rounded-full border border-primary/40 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-secondary"
        >
          {expanded ? 'Show Less' : `Read More (${reviews.length - 4})`}
        </button>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-sm space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-foreground">Your Rating</span>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-muted-foreground hover:text-foreground"
              aria-label="Close review form"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                aria-label={`Rate ${star} stars`}
                className="p-0.5 transition-transform hover:scale-110"
              >
                <Star
                  size={24}
                  className={star <= rating ? 'text-amber-400' : 'text-amber-200'}
                  fill={star <= rating ? 'currentColor' : 'none'}
                />
              </button>
            ))}
            <span className="ml-2 text-xs text-muted-foreground">{rating} / 5</span>
          </div>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            placeholder="Share what you loved about this handcrafted piece..."
            className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Submit Review'}
          </button>
        </form>
      )}

      {!showForm && (
        <button
          type="button"
          onClick={handleOpenForm}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:opacity-90"
        >
          <PenLine size={16} />
          Write a Review
        </button>
      )}
    </section>
  )
}
