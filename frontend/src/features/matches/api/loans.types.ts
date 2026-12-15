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
export interface ReceivedLoans {
  newCount: number
  items: {
    book: LoanBook
    pendingCount: number
    newCount: number
    latestRequesters: Requester[]
  }[]
}
export interface BookLoans {
  book: LoanBook
  items: BookLoanRequest[]
}
export interface SentLoans {
  items: {
    id: string
    status: 'PENDING' | 'APPROVED' | 'CLOSED'
    createdAt: string
    book: LoanBook
    owner: { id: string; name: string }
    conversationId: string | null
  }[]
}
export interface RequestedLoan {
  id: string
  bookId: string
  status: 'PENDING'
  createdAt: string
}
