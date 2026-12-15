import type { TradeMatch } from '@/features/matches'

import type { FeedBook } from './discovery.types'

/**
 * Livros de troca de exemplo intercalados no feed (match-troca RN-23). Os
 * donos já "curtiram" o Dom Casmurro de exemplo do usuário: curtir dá match
 * sem chamar a API. Pessoas e capas são ilustrativas.
 */
const myExampleBook = {
  id: 'exemplo-dom-casmurro',
  title: 'Dom Casmurro',
  photo: '/mock/books/dom-1.jpg',
}

/** Posições do baralho em que os exemplos entram (RN-23). */
const EXAMPLE_POSITIONS = [0, 3, 6]

function example(
  book: Omit<FeedBook, 'shareTypes' | 'loanDays' | 'exampleMatch'>,
  article: 'da' | 'do',
): FeedBook {
  const match: TradeMatch = {
    conversationId: null,
    partner: { ...book.owner, photoUrl: null, article },
    myBook: myExampleBook,
    partnerBook: { id: book.id, title: book.title, photo: book.photos[0] },
  }
  return { ...book, shareTypes: ['trade'], loanDays: null, exampleMatch: match }
}

const examples: FeedBook[] = [
  example(
    {
      id: 'exemplo-a-hora-da-estrela',
      title: 'A hora da estrela',
      author: 'Clarice Lispector',
      condition: 'bem conservado',
      owner: { id: 'exemplo-marina-costa', name: 'Marina Costa' },
      photos: ['/mock/books/estrela-1.jpg', '/mock/books/estrela-2.jpg'],
      surface: 'cream',
    },
    'da',
  ),
  example(
    {
      id: 'exemplo-grande-sertao',
      title: 'Grande sertão: veredas',
      author: 'Guimarães Rosa',
      condition: 'marcas de uso',
      owner: { id: 'exemplo-joao-pereira', name: 'João Pereira' },
      photos: ['/mock/books/sertao-1.jpg'],
      surface: 'mint',
    },
    'do',
  ),
  example(
    {
      id: 'exemplo-a-paixao-segundo-gh',
      title: 'A paixão segundo G.H.',
      author: 'Clarice Lispector',
      condition: 'como novo',
      owner: { id: 'exemplo-paula-reis', name: 'Paula Reis' },
      photos: ['/mock/books/gh-1.jpg'],
      surface: 'cream',
    },
    'da',
  ),
]

/** Exemplos curtidos, até recarregar a página. */
const likedExampleIds = new Set<string>()

export function markExampleLiked(id: string) {
  likedExampleIds.add(id)
}

/**
 * Exemplos que o feed esconde, lidos ao abrir a home. Não muda com a home
 * aberta: tirar um card do meio do baralho deslocaria os seguintes.
 */
export function likedExamplesSnapshot(): ReadonlySet<string> {
  return new Set(likedExampleIds)
}

/** Intercala no feed real os exemplos que não estão escondidos. */
export function withExamples(
  books: FeedBook[],
  hiddenIds: ReadonlySet<string>,
): FeedBook[] {
  const result = [...books]
  examples
    .filter((item) => !hiddenIds.has(item.id))
    .forEach((item, order) => {
      const position = Math.min(EXAMPLE_POSITIONS[order], result.length)
      result.splice(position, 0, item)
    })
  return result
}
