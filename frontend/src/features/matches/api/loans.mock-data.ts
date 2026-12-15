import type {
  BookLoanRequest,
  BookLoans,
  LoanBook,
  LoanRequester,
  ReceivedLoanItem,
  SentLoanItem,
} from './loans.types'

/**
 * Exemplos das abas Pedidos e Enviados (emprestimo-livro RN-37 e RN-38):
 * pessoas, capas e datas são ilustrativas e ficam só na memória da tela.
 */

const HOUR_MS = 3_600_000
const DAY_MS = 24 * HOUR_MS

function ago(ms: number) {
  return new Date(Date.now() - ms).toISOString()
}

/** O livro de empréstimo de exemplo do usuário, pedido pelos exemplos. */
const exampleMyBook: LoanBook = {
  id: 'exemplo-a-hora-da-estrela',
  title: 'A hora da estrela',
  loanDays: 21,
  coverUrl: '/mock/books/estrela-1.jpg',
}

const marina: LoanRequester = {
  id: 'exemplo-marina-costa',
  name: 'Marina Costa',
  photoUrl: null,
  memberSince: ago(240 * DAY_MS),
  city: { name: 'São Paulo', uf: 'SP' },
  bio: 'Leio no metrô, a caminho do trabalho. Gosto de romances brasileiros e de poesia.',
  genres: [
    { id: 'exemplo-romance', name: 'Romance' },
    { id: 'exemplo-poesia', name: 'Poesia' },
  ],
}
const joao: LoanRequester = {
  id: 'exemplo-joao-pereira',
  name: 'João Pereira',
  photoUrl: null,
  memberSince: ago(10 * DAY_MS),
  city: { name: 'São Paulo', uf: 'SP' },
  bio: null,
  genres: [],
}
const paula: LoanRequester = {
  id: 'exemplo-paula-reis',
  name: 'Paula Reis',
  photoUrl: null,
  memberSince: ago(420 * DAY_MS),
  city: { name: 'São Paulo', uf: 'SP' },
  bio: 'Professora de literatura. Devolvo os livros do jeito que recebi.',
  genres: [{ id: 'exemplo-classicos', name: 'Clássicos' }],
}

function createExampleRequests(): BookLoanRequest[] {
  return [
    {
      id: 'exemplo-pedido-marina',
      createdAt: ago(2 * HOUR_MS),
      seen: false,
      requester: marina,
    },
    {
      id: 'exemplo-pedido-joao',
      createdAt: ago(5 * HOUR_MS),
      seen: false,
      requester: joao,
    },
    {
      id: 'exemplo-pedido-paula',
      createdAt: ago(DAY_MS + 3 * HOUR_MS),
      seen: true,
      requester: paula,
    },
  ]
}

/** Pedidos de exemplo ainda pendentes: aprovar tira o livro até recarregar. */
let exampleRequests = createExampleRequests()

export function isExampleLoan(id: string) {
  return id.startsWith('exemplo-')
}

/** O livro de exemplo na aba Pedidos, enquanto tiver pedidos pendentes. */
export function listExampleReceived(): ReceivedLoanItem[] {
  if (exampleRequests.length === 0) return []
  return [
    {
      book: exampleMyBook,
      pendingCount: exampleRequests.length,
      newCount: exampleRequests.filter((request) => !request.seen).length,
      latestRequesters: exampleRequests.slice(0, 3).map(({ requester }) => ({
        id: requester.id,
        name: requester.name,
        photoUrl: requester.photoUrl,
      })),
    },
  ]
}

export function exampleBookLoans(bookId: string): BookLoans | null {
  if (bookId !== exampleMyBook.id) return null
  return { book: exampleMyBook, items: exampleRequests }
}

export function markExampleRequestsAsSeen(requestIds: readonly string[]) {
  exampleRequests = exampleRequests.map((request) =>
    requestIds.includes(request.id) ? { ...request, seen: true } : request,
  )
}

/**
 * Aprova um pedido de exemplo: como na aprovação real, os demais pedidos do
 * livro se encerram, e o livro sai da aba Pedidos.
 */
export function approveExampleRequest(requestId: string) {
  const request = exampleRequests.find(({ id }) => id === requestId)
  if (!request) return null
  exampleRequests = []
  return { book: exampleMyBook, requester: request.requester }
}

/**
 * Exemplos de Enviados, um em cada estado. O aprovado abre a conversa de
 * exemplo de empréstimo que já existe em Mensagens.
 */
export function listExampleSent(): SentLoanItem[] {
  return [
    {
      id: 'exemplo-enviado-grande-sertao',
      status: 'PENDING',
      createdAt: ago(3 * HOUR_MS),
      book: {
        id: 'exemplo-grande-sertao',
        title: 'Grande sertão: veredas',
        loanDays: 30,
        coverUrl: '/mock/books/sertao-1.jpg',
      },
      owner: { id: marina.id, name: marina.name },
      conversationId: null,
    },
    {
      id: 'exemplo-enviado-ensaio-sobre-a-cegueira',
      status: 'APPROVED',
      createdAt: ago(DAY_MS),
      book: {
        id: 'exemplo-ensaio-sobre-a-cegueira',
        title: 'Ensaio sobre a cegueira',
        loanDays: 15,
        coverUrl: '/mock/books/cegueira-1.jpg',
      },
      owner: { id: 'exemplo-rafael-souza', name: 'Rafael Souza' },
      conversationId: 'conversa-ensaio-sobre-a-cegueira',
    },
    {
      id: 'exemplo-enviado-o-cortico',
      status: 'CLOSED',
      createdAt: ago(4 * DAY_MS),
      book: {
        id: 'exemplo-o-cortico',
        title: 'O cortiço',
        loanDays: 20,
        coverUrl: '/mock/books/cortico-1.jpg',
      },
      owner: { id: joao.id, name: joao.name },
      conversationId: null,
    },
  ]
}
