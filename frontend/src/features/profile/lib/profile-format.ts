import type { RatingCount, ReviewContext } from '../api/profile.types'

/** "1 avaliação", "8 avaliações". */
export function pluralize(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`
}

export function countRatings(ratings: RatingCount[]) {
  return ratings.reduce((total, rating) => total + rating.count, 0)
}

/** Média das notas, ou `null` sem nenhuma avaliação. */
export function averageRating(ratings: RatingCount[]) {
  const total = countRatings(ratings)

  if (total === 0) return null

  const sum = ratings.reduce(
    (accumulated, rating) => accumulated + rating.stars * rating.count,
    0,
  )

  return sum / total
}

/** 4.875 vira "4,9". */
export function formatRating(value: number) {
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
}

/** 1 vira "100%". */
export function formatPercent(fraction: number) {
  return fraction.toLocaleString('pt-BR', {
    style: 'percent',
    maximumFractionDigits: 0,
  })
}

/** "março de 2026". */
export function formatMonthYear(isoDate: string) {
  return new Date(isoDate).toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  })
}

/** "novembro" no ano atual; "novembro de 2025" nos anteriores. */
export function formatReviewMonth(isoDate: string, now = new Date()) {
  const date = new Date(isoDate)

  return date.toLocaleDateString('pt-BR', {
    month: 'long',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  })
}

const reviewContextLabels: Record<ReviewContext, string> = {
  trade: 'Troca',
  loan: 'Empréstimo',
  donation: 'Doação',
}

export function reviewContextLabel(context: ReviewContext) {
  return reviewContextLabels[context]
}
