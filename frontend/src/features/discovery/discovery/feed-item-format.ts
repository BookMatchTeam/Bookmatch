import type { CardSurface, FeedItem, ListingType } from './discovery.types'

export const listingLabels: Record<ListingType, string> = {
  loan: 'Empréstimo',
  donation: 'Doação',
  trade: 'Troca',
  group: 'Grupo',
}

export const listingDotClassNames: Record<ListingType, string> = {
  loan: 'bg-listing-loan',
  donation: 'bg-listing-donation',
  trade: 'bg-listing-trade',
  group: 'bg-listing-group',
}

export const surfaceClassNames: Record<CardSurface, string> = {
  mint: 'bg-brand-mint',
  cream: 'bg-brand-cream',
}

const distanceFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

export function formatDistance(distanceKm: number) {
  return `${distanceFormatter.format(distanceKm)} km`
}

export function getFirstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name
}

/** Linha de local do card: bairro, distância e estado do livro. */
export function describeLocation(item: FeedItem) {
  if (item.kind === 'group') {
    return [item.place, formatDistance(item.distanceKm)].join(' · ')
  }

  return [item.neighborhood, formatDistance(item.distanceKm), item.condition].join(
    ' · ',
  )
}
