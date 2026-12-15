import type { FeedBook, FeedBookResponse } from '@/features/discovery'

/** Formatos das rotas de troca (`docs/contrato-api.md`, seção Trocas). */
export interface ApiTradeBook {
  id: string
  title: string
  coverUrl: string
}
export interface ApiTradePerson {
  id: string
  name: string
  photoUrl: string | null
}
export interface ApiReceivedTradeLike {
  id: string
  createdAt: string
  book: ApiTradeBook
  liker: ApiTradePerson
  likerTradeBookCount: number
}
export interface ApiTradeMatch {
  conversationId: string
  partner: ApiTradePerson
  myBook: ApiTradeBook
  partnerBook: ApiTradeBook
}
export interface ApiLikedTradeBook {
  id: string
  bookId: string
  createdAt: string
  match: ApiTradeMatch | null
}
export interface ApiTradeShelf {
  like: ApiReceivedTradeLike
  items: FeedBookResponse[]
}

/** Livro como as telas de troca o mostram: a capa já é um endereço pronto. */
export interface TradeBook {
  id: string
  title: string
  photo: string
}
export interface TradePerson {
  id: string
  name: string
  photoUrl: string | null
  /** "da" ou "do", só nos exemplos; as pessoas reais usam "de". */
  article?: 'da' | 'do'
}
/** Match de troca, real ou de exemplo (match-troca RN-15, RN-23). */
export interface TradeMatch {
  /** `null` nos exemplos: a conversa de exemplo é criada ao abrir. */
  conversationId: string | null
  partner: TradePerson
  /** Livro do usuário, que a outra pessoa curtiu. */
  myBook: TradeBook
  /** Livro da outra pessoa, que o usuário curtiu. */
  partnerBook: TradeBook
}
export interface ReceivedTradeLike {
  id: string
  createdAt: string
  book: TradeBook
  liker: TradePerson
  likerTradeBookCount: number
  example: boolean
}
export interface ReceivedTrades {
  items: ReceivedTradeLike[]
  /** Curtidas reais, que entram no badge da navegação (RN-18). */
  realCount: number
  /** Mensagem quando só as curtidas reais falharam. */
  realError: string | null
}
export interface TradeShelf {
  like: ReceivedTradeLike
  items: FeedBook[]
}
export interface LikeTradeBookInput {
  book: FeedBook
  /** Curtida que abriu a estante de troca (RN-09). */
  replyToLikeId?: string
}
