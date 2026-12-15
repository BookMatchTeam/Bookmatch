export interface LoanBook {
  id: string
  title: string
  loanDays: number | null
  coverUrl: string
}
export interface Requester {
  id: string
  name: string
  photoUrl: string | null
}
export interface LoanRequester extends Requester {
  memberSince: string
  city: { name: string; uf: string }
  bio: string | null
  genres: { id: string; name: string }[]
}
export interface BookLoanRequest {
  id: string
  createdAt: string
  seen: boolean
  requester: LoanRequester
}
export interface ReceivedLoanItem {
  book: LoanBook
  pendingCount: number
  newCount: number
  latestRequesters: Requester[]
}
/** Resposta de `GET /api/me/loan-requests/received`. */
export interface ApiReceivedLoans {
  newCount: number
  items: ReceivedLoanItem[]
}
/** Aba Pedidos: os exemplos vêm antes dos livros reais (RN-37). */
export interface ReceivedLoans {
  /** Pedidos novos reais, para o badge da navegação. */
  newCount: number
  /** Pedidos novos reais e de exemplo, para o badge da aba. */
  tabNewCount: number
  items: (ReceivedLoanItem & { example: boolean })[]
  realError: string | null
}
export interface BookLoans {
  book: LoanBook
  items: BookLoanRequest[]
}
export interface SentLoanItem {
  id: string
  status: 'PENDING' | 'APPROVED' | 'CLOSED'
  createdAt: string
  book: LoanBook
  owner: { id: string; name: string }
  conversationId: string | null
}
/** Resposta de `GET /api/me/loan-requests/sent`. */
export interface ApiSentLoans {
  items: SentLoanItem[]
}
/** Aba Enviados: os exemplos vêm antes dos pedidos reais (RN-38). */
export interface SentLoans {
  items: (SentLoanItem & { example: boolean })[]
  realError: string | null
}
export interface RequestedLoan {
  id: string
  bookId: string
  status: 'PENDING'
  createdAt: string
}
