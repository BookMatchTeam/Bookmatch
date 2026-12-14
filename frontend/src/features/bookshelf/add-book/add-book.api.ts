import { apiClient } from '@/services/api'

import type { ShareType } from '../api/bookshelf.types'
import type {
  ApiBookCondition,
  ApiShareType,
  BookResponse,
} from '../api/books.types'
import type { BookCondition } from './add-book.schema'
import type { PublishBookRequest } from './add-book.types'

/** O envio leva até 3 fotos: mais tempo que o padrão de 15 segundos. */
const PUBLISH_TIMEOUT_MS = 60_000

const conditionsToApi: Record<BookCondition, ApiBookCondition> = {
  'like-new': 'LIKE_NEW',
  good: 'GOOD',
  worn: 'WORN',
  annotated: 'ANNOTATED',
}

const shareTypesToApi: Record<ShareType, ApiShareType> = {
  loan: 'LOAN',
  trade: 'TRADE',
  donation: 'DONATION',
}

/** Publica o livro com as fotos, num único `multipart/form-data` (RN-27). */
export function createBook(request: PublishBookRequest) {
  const form = new FormData()

  form.append('title', request.title)
  form.append('author', request.author)
  form.append('condition', conditionsToApi[request.condition])

  for (const type of request.shareTypes) {
    form.append('shareTypes', shareTypesToApi[type])
  }

  // O prazo só vai quando o livro aceita empréstimo (RN-04).
  if (request.shareTypes.includes('loan')) {
    form.append('loanDays', String(request.loanDays))
  }

  const { cover, pages, detail } = request.photos

  if (cover) form.append('cover', cover.blob, 'cover.jpg')
  if (pages) form.append('pages', pages.blob, 'pages.jpg')
  if (detail) form.append('detail', detail.blob, 'detail.jpg')

  return apiClient.post<BookResponse>('api/books', form, {
    timeoutMs: PUBLISH_TIMEOUT_MS,
  })
}
