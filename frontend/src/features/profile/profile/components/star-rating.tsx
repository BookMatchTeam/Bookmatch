import { Star } from 'lucide-react'

import { cn } from '@/lib/utils'

import { formatRating } from '../../lib/profile-format'

interface StarRatingProps {
  /** Nota de 0 a 5; arredonda para a estrela mais próxima. */
  rating: number
  className?: string
}

/** Cinco estrelas, preenchidas até a nota. */
export function StarRating({ rating, className }: StarRatingProps) {
  const filled = Math.round(rating)

  return (
    <span
      className={cn('inline-flex items-center gap-0.5', className)}
      role="img"
      aria-label={`Nota ${formatRating(rating)} de 5`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          className={cn(
            'size-4',
            index < filled
              ? 'fill-brand-gold text-brand-gold'
              : 'fill-muted text-muted',
          )}
          key={index}
          aria-hidden="true"
        />
      ))}
    </span>
  )
}
