import { apiClient, buildApiUrl } from '@/services/api'

import type { OfferedBook, ShareType } from './bookshelf.types'
import type { ApiShareType, BookResponse } from './books.types'

const shareTypesFromApi: Record<ApiShareType, ShareType> = {
  LOAN: 'loan',
  TRADE: 'trade',
  DONATION: 'donation',
}

/** Livros do usuário da sessão, do mais novo para o mais antigo. */
export function listMyBooks(signal?: AbortSignal) {
  return apiClient.get<BookResponse[]>('api/me/books', { signal })
}

/** Livro da API no formato do card de Ofereço. A foto do card é a capa. */
export function toOfferedBook(book: BookResponse): OfferedBook {
  const cover = book.photos.find((photo) => photo.role === 'COVER')

  return {
    id: book.id,
    title: book.title,
    author: book.author,
    photo: cover ? buildApiUrl(cover.url).toString() : '',
    shareTypes: book.shareTypes.map((type) => shareTypesFromApi[type]),
    status:
      book.status === 'LENT'
        ? 'lent'
        : book.status === 'PAUSED'
          ? 'paused'
          : 'available',
    // Curtidas e matches entram com as specs de descoberta e de match.
    likes: 0,
    matches: 0,
  }
}
