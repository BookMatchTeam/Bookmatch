import { UserAvatar } from '@/components/user-avatar'

import type { MyProfile, RatingCount, Review } from '../../api/profile.types'
import {
  averageRating,
  countRatings,
  formatRating,
  formatReviewMonth,
  pluralize,
  reviewContextLabel,
} from '../../lib/profile-format'
import { StarRating } from './star-rating'

/** Aba Avaliações: resumo das notas e as avaliações mais recentes. */
export function ReviewsTab({ profile }: { profile: MyProfile }) {
  return (
    <div className="flex flex-col gap-4 pt-2">
      <RatingSummary ratings={profile.ratings} />

      {profile.reviews.length > 0 ? (
        <ul className="flex flex-col gap-4">
          {profile.reviews.map((review) => (
            <li key={review.id}>
              <ReviewCard review={review} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-4 text-center text-base font-medium">
          Você ainda não recebeu avaliações.
        </p>
      )}

      <p className="px-2 pt-2 text-center text-sm text-muted-foreground">
        Só quem trocou, pegou emprestado ou recebeu uma doação sua pode avaliar.
      </p>
    </div>
  )
}

function RatingSummary({ ratings }: { ratings: RatingCount[] }) {
  const average = averageRating(ratings)
  const total = countRatings(ratings)
  const highest = Math.max(1, ...ratings.map((rating) => rating.count))
  const byStars = [...ratings].sort((a, b) => b.stars - a.stars)

  return (
    <section
      className="grid grid-cols-[auto_1fr] items-center gap-5 rounded-2xl border px-4 py-5 sm:gap-8 sm:px-6"
      aria-label="Resumo das avaliações"
    >
      <div className="flex flex-col items-center gap-1">
        <p className="text-5xl leading-none font-semibold tracking-tight">
          {average === null ? '–' : formatRating(average)}
        </p>
        <StarRating rating={average ?? 0} />
        <p className="text-sm text-muted-foreground">
          {pluralize(total, 'avaliação', 'avaliações')}
        </p>
      </div>

      <ul className="flex flex-col gap-1.5">
        {byStars.map((rating) => (
          <li
            className="grid grid-cols-[0.75rem_1fr_1.25rem] items-center gap-2.5 text-sm text-muted-foreground"
            key={rating.stars}
            aria-label={`${pluralize(rating.count, 'avaliação', 'avaliações')} com nota ${rating.stars}`}
          >
            <span aria-hidden="true">{rating.stars}</span>
            <span className="h-2 overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full rounded-full bg-brand-gold"
                style={{ width: `${(rating.count / highest) * 100}%` }}
              />
            </span>
            <span className="text-right" aria-hidden="true">
              {rating.count}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border p-4 sm:p-5">
      <header className="flex items-start gap-3">
        <UserAvatar
          className="size-11 text-sm"
          name={review.author.name}
          colorSeed={review.author.id}
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold">
            {review.author.name}
          </p>
          <p className="text-sm text-muted-foreground">
            {reviewContextLabel(review.context)} ·{' '}
            <time dateTime={review.createdAt}>
              {formatReviewMonth(review.createdAt)}
            </time>
          </p>
        </div>
        <StarRating className="mt-1 flex-none" rating={review.rating} />
      </header>
      <p className="text-base leading-relaxed">{review.comment}</p>
    </article>
  )
}
