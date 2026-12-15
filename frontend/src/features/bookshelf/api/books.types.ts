/** Formatos da API de livros (`frontend/docs/contrato-api.md`, seção Livros). */

export type ApiBookCondition = 'LIKE_NEW' | 'GOOD' | 'WORN' | 'ANNOTATED'

export type ApiShareType = 'LOAN' | 'TRADE' | 'DONATION'

export type ApiBookStatus = 'AVAILABLE' | 'PAUSED' | 'LENT'

export type ApiBookPhotoRole = 'COVER' | 'PAGES' | 'DETAIL'

export interface BookPhotoResponse {
  id: string
  role: ApiBookPhotoRole
  width: number
  height: number
  /** Caminho da rota de foto, relativo à raiz da API. */
  url: string
}

export interface BookResponse {
  id: string
  title: string
  author: string
  condition: ApiBookCondition
  /** Sempre na ordem LOAN, TRADE, DONATION. */
  shareTypes: ApiShareType[]
  /** `null` quando o livro não aceita empréstimo. */
  loanDays: number | null
  status: ApiBookStatus
  /** Na ordem COVER, PAGES, DETAIL. */
  photos: BookPhotoResponse[]
  createdAt: string
}
