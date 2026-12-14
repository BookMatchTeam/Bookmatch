import type { AddBookFormInput } from './add-book.schema'
import type { DeliveryPlace } from './add-book.types'

/**
 * Fotos que a câmera simulada "tira", na ordem: capa, páginas e detalhe.
 *
 * TODO: trocar pela câmera do aparelho (getUserMedia ou input com `capture`).
 */
export const mockCameraShots = [
  '/mock/books/macunaima-1.jpg',
  '/mock/books/macunaima-2.jpg',
  '/mock/books/macunaima-1.jpg',
] as const

/**
 * Livro "reconhecido" pela capa, para preencher título e autor.
 *
 * TODO: trocar pelo reconhecimento da capa no backend.
 */
export const mockRecognizedBook = {
  title: 'Macunaíma',
  author: 'Mário de Andrade',
}

/** TODO: trocar pelos locais de entrega cadastrados no perfil. */
export const mockDeliveryPlaces: DeliveryPlace[] = [
  {
    id: 'pinheiros-public',
    label: 'Pinheiros · locais públicos',
    neighborhood: 'Pinheiros',
  },
  {
    id: 'vila-madalena-public',
    label: 'Vila Madalena · locais públicos',
    neighborhood: 'Vila Madalena',
  },
  {
    id: 'biblioteca-mario-de-andrade',
    label: 'Biblioteca Mário de Andrade',
    neighborhood: 'Centro',
  },
]

/** Quem vê o livro publicado. TODO: vir das preferências do usuário. */
export const mockAudienceLabel = 'Toda a comunidade e o grupo Entre páginas'

export const addBookDefaultValues: AddBookFormInput = {
  title: mockRecognizedBook.title,
  author: mockRecognizedBook.author,
  condition: 'good',
  shareTypes: ['loan'],
  loanDays: 30,
  placeId: mockDeliveryPlaces[0].id,
}
