import type { BookResponse } from '../api/books.types'
import type { AddBookFormValues } from './add-book.schema'

/** Espaços de foto, na ordem em que a tela os pede (RN-22). */
export const photoSlots = ['cover', 'pages', 'detail'] as const

export type PhotoSlot = (typeof photoSlots)[number]

export interface BookPhoto {
  /** Foto já reduzida, em JPEG (RN-25). */
  blob: Blob
  /** Endereço local para a miniatura (`URL.createObjectURL`). */
  url: string
}

export type BookPhotos = Partial<Record<PhotoSlot, BookPhoto>>

export interface PublishBookRequest extends AddBookFormValues {
  photos: BookPhotos
}

export interface PublishBookResponse {
  book: BookResponse
  /** Quantos livros a estante tem depois da publicação (RN-28). */
  offeredCount: number
}
