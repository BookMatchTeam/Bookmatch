/** Formatos de `GET /api/books/feed` (`docs/contrato-api.md`, seção Livros). */

export type ApiBookCondition = 'LIKE_NEW' | 'GOOD' | 'WORN' | 'ANNOTATED'

export type ApiShareType = 'LOAN' | 'TRADE' | 'DONATION'

export interface FeedBookResponse {
  id: string
  title: string
  author: string
  condition: ApiBookCondition
  /** Sempre na ordem LOAN, TRADE, DONATION. */
  shareTypes: ApiShareType[]
  loanDays: number | null
  /** Na ordem COVER, PAGES, DETAIL; `url` relativa à raiz da API. */
  photos: {
    id: string
    role: string
    width: number
    height: number
    url: string
  }[]
  owner: { id: string; name: string }
  createdAt: string
}

export interface BookFeedResponse {
  /** De 0 a 10 livros, do mais novo para o mais antigo. */
  items: FeedBookResponse[]
  /** `null` na última página. */
  nextCursor: string | null
}

export type ShareType = 'loan' | 'trade' | 'donation'

export type CardSurface = 'mint' | 'cream'

/** Livro como o card da home o mostra. */
export interface FeedBook {
  loanDays: number | null
  id: string
  title: string
  author: string
  shareTypes: ShareType[]
  /** Rótulo da conservação, em minúsculas. */
  condition: string
  owner: {
    id: string
    name: string
  }
  /** Endereços absolutos das fotos, na ordem capa, páginas, detalhe. */
  photos: string[]
  surface: CardSurface
  /**
   * Preenchido quando o dono já curtiu um livro da estante do usuário. A API
   * ainda não o envia: entra com a spec de match.
   */
  mutualLike?: {
    bookTitle: string
    bookPhoto: string
  }
}
