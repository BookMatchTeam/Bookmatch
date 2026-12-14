import { wait } from '../api/bookshelf.api'
import { mockBookshelf } from '../api/bookshelf.mock-data'
import type { OfferedBook } from '../api/bookshelf.types'
import type { PublishBookRequest, PublishBookResponse } from './add-book.types'

const MOCK_LATENCY_MS = 600

/**
 * Publica o livro na estante do usuário.
 *
 * TODO: trocar pelo `apiClient` quando o backend expuser a rota. Por enquanto
 * guarda o livro nos dados de exemplo, que valem até recarregar a página.
 */
export async function publishBook(
  request: PublishBookRequest,
): Promise<PublishBookResponse> {
  await wait(MOCK_LATENCY_MS)

  const book: OfferedBook = {
    id: `offer-${Date.now()}`,
    title: request.title,
    author: request.author,
    photo: request.photos[0],
    shareTypes: request.shareTypes,
    status: 'available',
    likes: 0,
    matches: 0,
  }

  mockBookshelf.offered.unshift(book)

  return { book, offeredCount: mockBookshelf.offered.length }
}
