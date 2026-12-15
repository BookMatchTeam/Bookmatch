import { apiClient, buildApiUrl } from '@/services/api'

import type {
  ApiBookCondition,
  ApiShareType,
  BookFeedResponse,
  CardSurface,
  FeedBook,
  FeedBookResponse,
  ShareType,
} from './discovery.types'

const shareTypesFromApi: Record<ApiShareType, ShareType> = {
  LOAN: 'loan',
  TRADE: 'trade',
  DONATION: 'donation',
}

/** Os mesmos rótulos do cadastro de livro, em minúsculas. */
const conditionLabels: Record<ApiBookCondition, string> = {
  LIKE_NEW: 'como novo',
  GOOD: 'bem conservado',
  WORN: 'marcas de uso',
  ANNOTATED: 'com anotações',
}

const surfaces: CardSurface[] = ['mint', 'cream']

/**
 * Uma página do feed da home: livros de outras pessoas da cidade do usuário.
 * Sem `cursor`, vem a primeira página.
 */
export function getBookFeed(cursor: string | null, signal?: AbortSignal) {
  const path = cursor
    ? `api/books/feed?${new URLSearchParams({ cursor }).toString()}`
    : 'api/books/feed'

  return apiClient.get<BookFeedResponse>(path, { signal })
}

/** Livro da API no formato do card. A cor do card alterna pela posição. */
export function toFeedBook(book: FeedBookResponse, position: number): FeedBook {
  return {
    id: book.id,
    loanDays: book.loanDays,
    title: book.title,
    author: book.author,
    shareTypes: book.shareTypes.map((type) => shareTypesFromApi[type]),
    condition: conditionLabels[book.condition],
    owner: { id: book.owner.id, name: book.owner.name },
    photos: book.photos.map((photo) => buildApiUrl(photo.url).toString()),
    surface: surfaces[position % surfaces.length],
  }
}
