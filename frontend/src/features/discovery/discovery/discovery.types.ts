export const discoveryFeeds = ['for-you', 'nearby', 'following'] as const

export type DiscoveryFeed = (typeof discoveryFeeds)[number]

export interface DiscoveryFeedParams {
  feed: DiscoveryFeed
  maxDistanceKm: number
}

export type ListingType = 'loan' | 'donation' | 'trade' | 'group'

export type CardSurface = 'mint' | 'cream'

interface FeedItemBase {
  id: string
  type: ListingType
  title: string
  subtitle: string
  /** Por que o item foi recomendado. */
  reason: string
  neighborhood: string
  distanceKm: number
  surface: CardSurface
}

export interface BookFeedItem extends FeedItemBase {
  kind: 'book'
  condition: string
  owner: {
    id: string
    name: string
  }
  photos: string[]
  /** Preenchido quando o dono já curtiu um livro da estante do usuário. */
  mutualLike?: {
    bookTitle: string
    bookPhoto: string
  }
}

export interface GroupFeedItem extends FeedItemBase {
  kind: 'group'
  meetingLabel: string
  place: string
}

export type FeedItem = BookFeedItem | GroupFeedItem
