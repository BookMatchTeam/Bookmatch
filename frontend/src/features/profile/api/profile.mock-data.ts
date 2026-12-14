import type { MyProfile } from './profile.types'

/**
 * Perfil de exemplo, enquanto a spec de perfil não existe. Nome, cidade e
 * avatar já vêm da sessão. As capas ficam em `public/mock/books`, fora do
 * cache do service worker.
 */
export const mockProfile: MyProfile = {
  memberSince: '2026-03-09T12:00:00.000Z',
  bio: 'Professora de literatura, leio no metrô e adoro clássicos brasileiros. Prefiro combinar entregas perto da estação Fradique Coutinho.',
  stats: {
    booksCirculated: 12,
    onTimeReturnRate: 1,
  },
  genres: [
    { id: 'classicos-brasileiros', name: 'Clássicos brasileiros', favorite: true },
    { id: 'romance', name: 'Romance', favorite: true },
    { id: 'poesia', name: 'Poesia', favorite: true },
    { id: 'contos', name: 'Contos', favorite: false },
    { id: 'nao-ficcao', name: 'Não ficção', favorite: false },
  ],
  wishlist: [
    { id: 'wish-torto-arado', title: 'Torto arado', photo: '/mock/books/torto-1.jpg' },
    { id: 'wish-vidas-secas', title: 'Vidas secas', photo: '/mock/books/vidas-1.jpg' },
    {
      id: 'wish-ensaio-cegueira',
      title: 'Ensaio sobre a cegueira',
      photo: '/mock/books/cegueira-1.jpg',
    },
    {
      id: 'wish-quarto-despejo',
      title: 'Quarto de despejo',
      photo: '/mock/books/quarto-1.jpg',
    },
  ],
  ratings: [
    { stars: 5, count: 7 },
    { stars: 4, count: 1 },
    { stars: 3, count: 0 },
    { stars: 2, count: 0 },
    { stars: 1, count: 0 },
  ],
  reviews: [
    {
      id: 'review-bia-martins',
      author: { id: 'user-bia-martins', name: 'Bia Martins' },
      rating: 5,
      context: 'trade',
      createdAt: '2026-11-18T15:00:00.000Z',
      comment:
        'Livro impecável e chegou no horário combinado. Super recomendo trocar com ela!',
    },
    {
      id: 'review-joao-pereira',
      author: { id: 'user-joao-pereira', name: 'João Pereira' },
      rating: 5,
      context: 'loan',
      createdAt: '2026-10-22T15:00:00.000Z',
      comment:
        'Combinou tudo pelo chat rapidinho. Devolvi no prazo e ela foi super gentil.',
    },
    {
      id: 'review-paula-reis',
      author: { id: 'user-paula-reis', name: 'Paula Reis' },
      rating: 5,
      context: 'donation',
      createdAt: '2026-10-05T15:00:00.000Z',
      comment:
        'Doou O cortiço em ótimo estado e ainda me indicou outros livros do Aluísio.',
    },
  ],
  preferences: {
    discoveryRadiusKm: 5,
    deliverySpotsCount: 2,
    notificationsEnabled: true,
    signInMethod: 'google',
  },
}
