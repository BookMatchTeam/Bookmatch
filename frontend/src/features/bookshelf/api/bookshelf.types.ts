export const shareTypes = ['loan', 'trade', 'donation'] as const

/** Como o livro circula: empréstimo, troca ou doação. */
export type ShareType = (typeof shareTypes)[number]

export interface Person {
  id: string
  name: string
}

export interface BookRef {
  title: string
  photo: string
}

export type OfferedBookStatus =
  | 'available'
  | 'matched'
  | 'lent'
  | 'arranged'
  | 'paused'

/** Livro que a pessoa colocou para circular. */
export interface OfferedBook {
  id: string
  title: string
  author: string
  photo: string
  shareTypes: ShareType[]
  status: OfferedBookStatus
  likes: number
  matches: number
  /** Resumo do combinado, quando o livro está emprestado ou combinado. */
  note?: string
}

/** Match de troca esperando a pessoa combinar a entrega. */
export interface TradeMatchActivity {
  kind: 'trade-match'
  id: string
  partner: Person
  myBook: BookRef
  theirBook: BookRef
  matchedAt: string
}

/** Livro de outra pessoa que está emprestado para o usuário. */
export interface BorrowedActivity {
  kind: 'borrowed'
  id: string
  owner: Person
  book: BookRef
  startedAt: string
  dueAt: string
}

/** Livro do usuário emprestado para outra pessoa. */
export interface LentActivity {
  kind: 'lent'
  id: string
  borrower: Person
  book: BookRef
  startedAt: string
  dueAt: string
}

/** Doação combinada, com dia e lugar da retirada. */
export interface DonationPickupActivity {
  kind: 'donation-pickup'
  id: string
  recipient: Person
  book: BookRef
  pickupAt: string
  place: string
}

export type ShelfActivity =
  | TradeMatchActivity
  | BorrowedActivity
  | LentActivity
  | DonationPickupActivity

/** Algo que já circulou. */
export interface HistoryEntry {
  id: string
  type: ShareType
  photo: string
  title: string
  detail: string
  date: string
}

export type CirculationStats = Record<ShareType, number>

export interface Bookshelf {
  offered: OfferedBook[]
  activities: ShelfActivity[]
  history: HistoryEntry[]
  stats: CirculationStats
}
