import type { FeedBook } from '@/features/discovery'

import type { ReceivedTradeLike, TradeBook, TradePerson } from './trades.types'

/**
 * Exemplos da aba Trocas (match-troca RN-24): pessoas, capas e números são
 * ilustrativos e seguem a referência visual do fluxo de match.
 */

/** O livro de exemplo da estante do usuário que os exemplos curtiram. */
export const exampleMyBook: TradeBook = {
  id: 'exemplo-dom-casmurro',
  title: 'Dom Casmurro',
  photo: '/mock/books/dom-1.jpg',
}

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 3_600_000).toISOString()
}

function shelfBook(
  owner: TradePerson,
  book: Pick<FeedBook, 'id' | 'title' | 'author' | 'condition' | 'photos'>,
  position: number,
): FeedBook {
  return {
    ...book,
    loanDays: null,
    shareTypes: ['trade'],
    owner: { id: owner.id, name: owner.name },
    surface: position % 2 === 0 ? 'mint' : 'cream',
  }
}

const clara: TradePerson = {
  id: 'exemplo-clara-lima',
  name: 'Clara Lima',
  photoUrl: null,
  article: 'da',
}
const rafael: TradePerson = {
  id: 'exemplo-rafael-souza',
  name: 'Rafael Souza',
  photoUrl: null,
  article: 'do',
}

const shelves: Record<string, FeedBook[]> = {
  'exemplo-curtida-clara': [
    shelfBook(
      clara,
      {
        id: 'exemplo-memorias-postumas',
        title: 'Memórias póstumas de Brás Cubas',
        author: 'Machado de Assis',
        condition: 'ótimo estado · capa um pouco gasta',
        photos: ['/mock/books/memorias-1.jpg'],
      },
      0,
    ),
    shelfBook(
      clara,
      {
        id: 'exemplo-capitaes-da-areia',
        title: 'Capitães da Areia',
        author: 'Jorge Amado',
        condition: 'bem conservado',
        photos: ['/mock/books/capitaes-1.jpg'],
      },
      1,
    ),
    shelfBook(
      clara,
      {
        id: 'exemplo-torto-arado',
        title: 'Torto arado',
        author: 'Itamar Vieira Junior',
        condition: 'como novo',
        photos: ['/mock/books/torto-1.jpg', '/mock/books/torto-2.jpg'],
      },
      2,
    ),
  ],
  'exemplo-curtida-rafael': [
    shelfBook(
      rafael,
      {
        id: 'exemplo-o-cortico',
        title: 'O cortiço',
        author: 'Aluísio Azevedo',
        condition: 'marcas de uso',
        photos: ['/mock/books/cortico-1.jpg'],
      },
      0,
    ),
    shelfBook(
      rafael,
      {
        id: 'exemplo-vidas-secas',
        title: 'Vidas secas',
        author: 'Graciliano Ramos',
        condition: 'bem conservado',
        photos: ['/mock/books/vidas-1.jpg', '/mock/books/vidas-2.jpg'],
      },
      1,
    ),
  ],
}

function createExampleLikes(): ReceivedTradeLike[] {
  return [
    {
      id: 'exemplo-curtida-clara',
      createdAt: hoursAgo(2),
      book: exampleMyBook,
      liker: clara,
      likerTradeBookCount: shelves['exemplo-curtida-clara'].length,
      example: true,
    },
    {
      id: 'exemplo-curtida-rafael',
      createdAt: hoursAgo(26),
      book: exampleMyBook,
      liker: rafael,
      likerTradeBookCount: shelves['exemplo-curtida-rafael'].length,
      example: true,
    },
  ]
}

/** Exemplos ainda na aba: dispensar ou dar match tira até recarregar. */
let exampleLikes = createExampleLikes()

export function isExampleTradeLike(id: string) {
  return id.startsWith('exemplo-')
}
export function listExampleLikes() {
  return exampleLikes
}
export function findExampleLike(id: string) {
  return exampleLikes.find((like) => like.id === id) ?? null
}
export function exampleShelf(id: string) {
  return shelves[id] ?? []
}
export function removeExampleLike(id: string) {
  exampleLikes = exampleLikes.filter((like) => like.id !== id)
}
