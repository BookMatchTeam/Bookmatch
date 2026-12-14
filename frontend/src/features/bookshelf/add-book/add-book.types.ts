import type { OfferedBook } from '../api/bookshelf.types'
import type { AddBookFormValues } from './add-book.schema'

export interface BookPhoto {
  id: string
  /** URL da foto: um exemplo da câmera simulada ou um data URL da galeria. */
  src: string
}

export interface PublishBookRequest extends AddBookFormValues {
  photos: string[]
}

export interface PublishBookResponse {
  book: OfferedBook
  /** Quantos livros a estante oferece depois da publicação. */
  offeredCount: number
}

export interface DeliveryPlace {
  id: string
  label: string
  neighborhood: string
}
