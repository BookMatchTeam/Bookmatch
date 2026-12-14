import type { Bookshelf } from './bookshelf.types'

const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

/** Datas relativas a hoje, para os prazos do exemplo continuarem coerentes. */
function fromNow({ days = 0, hours = 0 }: { days?: number; hours?: number }) {
  return new Date(Date.now() + days * DAY_MS + hours * HOUR_MS).toISOString()
}

/** Próximo sábado às 14h. */
function nextSaturdayAt14h() {
  const date = new Date()
  const daysAhead = (6 - date.getDay() + 7) % 7 || 7

  date.setDate(date.getDate() + daysAhead)
  date.setHours(14, 0, 0, 0)

  return date.toISOString()
}

/**
 * Estante de exemplo enquanto a API não existe. As fotos ficam em
 * `public/mock/books`, fora do cache do service worker.
 *
 * É um objeto mutável de propósito: publicar um livro no cadastro o acrescenta
 * aqui, e a Estante passa a mostrá-lo até a página ser recarregada.
 */
export const mockBookshelf: Bookshelf = {
  offered: [
    {
      id: 'offer-dom-casmurro',
      title: 'Dom Casmurro',
      author: 'Machado de Assis',
      photo: '/mock/books/dom-1.jpg',
      shareTypes: ['trade'],
      status: 'matched',
      likes: 4,
      matches: 1,
    },
    {
      id: 'offer-capitaes-da-areia',
      title: 'Capitães da Areia',
      author: 'Jorge Amado',
      photo: '/mock/books/capitaes-1.jpg',
      shareTypes: ['loan'],
      status: 'lent',
      likes: 3,
      matches: 0,
      note: 'Com João até 20 dez',
    },
    {
      id: 'offer-memorias-postumas',
      title: 'Memórias póstumas de Brás Cubas',
      author: 'Machado de Assis',
      photo: '/mock/books/memorias-1.jpg',
      shareTypes: ['loan'],
      status: 'available',
      likes: 2,
      matches: 0,
    },
    {
      id: 'offer-grande-sertao',
      title: 'Grande sertão: veredas',
      author: 'Guimarães Rosa',
      photo: '/mock/books/sertao-1.jpg',
      shareTypes: ['donation'],
      status: 'arranged',
      likes: 5,
      matches: 0,
      note: 'Paula busca no sábado',
    },
    {
      id: 'offer-paixao-gh',
      title: 'A paixão segundo G.H.',
      author: 'Clarice Lispector',
      photo: '/mock/books/gh-1.jpg',
      shareTypes: ['trade'],
      status: 'paused',
      likes: 1,
      matches: 0,
    },
  ],
  activities: [
    {
      kind: 'trade-match',
      id: 'activity-troca-bia',
      partner: { id: 'user-bia-martins', name: 'Bia Martins' },
      myBook: { title: 'Dom Casmurro', photo: '/mock/books/dom-1.jpg' },
      theirBook: { title: 'Torto arado', photo: '/mock/books/torto-1.jpg' },
      matchedAt: fromNow({ hours: -2 }),
    },
    {
      kind: 'borrowed',
      id: 'activity-vidas-secas',
      owner: { id: 'user-marina-costa', name: 'Marina Costa' },
      book: { title: 'Vidas secas', photo: '/mock/books/vidas-1.jpg' },
      startedAt: fromNow({ days: -8 }),
      dueAt: fromNow({ days: 29 }),
    },
    {
      kind: 'lent',
      id: 'activity-capitaes-joao',
      borrower: { id: 'user-joao-pereira', name: 'João Pereira' },
      book: { title: 'Capitães da Areia', photo: '/mock/books/capitaes-1.jpg' },
      startedAt: fromNow({ days: -24 }),
      dueAt: fromNow({ days: 6 }),
    },
    {
      kind: 'donation-pickup',
      id: 'activity-sertao-paula',
      recipient: { id: 'user-paula-reis', name: 'Paula Reis' },
      book: {
        title: 'Grande sertão: veredas',
        photo: '/mock/books/sertao-1.jpg',
      },
      pickupAt: nextSaturdayAt14h(),
      place: 'Biblioteca Mário de Andrade',
    },
  ],
  history: [
    {
      id: 'history-memorias-rafael',
      type: 'loan',
      photo: '/mock/books/memorias-1.jpg',
      title: 'Rafael devolveu Memórias póstumas',
      detail: 'Empréstimo · 30 dias',
      date: fromNow({ days: -12 }),
    },
    {
      id: 'history-cortico-paula',
      type: 'donation',
      photo: '/mock/books/cortico-1.jpg',
      title: 'Você doou O cortiço para Paula',
      detail: 'Doação',
      date: fromNow({ days: -26 }),
    },
    {
      id: 'history-cegueira-tiago',
      type: 'trade',
      photo: '/mock/books/cegueira-1.jpg',
      title: 'Você trocou Ensaio sobre a cegueira',
      detail: 'Troca com Tiago · recebeu Os sertões',
      date: fromNow({ days: -39 }),
    },
    {
      id: 'history-quarto-lucas',
      type: 'loan',
      photo: '/mock/books/quarto-1.jpg',
      title: 'Você devolveu Quarto de despejo',
      detail: 'Empréstimo do Lucas · 21 dias',
      date: fromNow({ days: -63 }),
    },
  ],
  stats: { loan: 4, trade: 3, donation: 2 },
}
