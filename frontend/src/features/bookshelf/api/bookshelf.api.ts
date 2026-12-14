import { listMyBooks, toOfferedBook } from './books.api'
import { mockBookshelf } from './bookshelf.mock-data'
import type { Bookshelf } from './bookshelf.types'

/**
 * Busca a estante do usuário. A aba Ofereço vem da API.
 *
 * TODO: trocar Em andamento e Histórico pela API quando as specs de match e
 * empréstimo existirem. Por enquanto são dados de exemplo.
 */
export async function getBookshelf(signal?: AbortSignal): Promise<Bookshelf> {
  const books = await listMyBooks(signal)

  return {
    ...structuredClone(mockBookshelf),
    offered: books.map(toOfferedBook),
  }
}
