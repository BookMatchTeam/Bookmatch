export interface ApiChatPartner {
  id: string
  name: string
  photoUrl: string | null
}
export interface ApiChatBook {
  id: string
  title: string
  coverUrl: string
}
export interface ApiChatMessage {
  id: string
  kind: 'TEXT' | 'LOAN_APPROVED' | 'TRADE_MATCHED'
  text: string | null
  sentAt: string
  fromMe: boolean
}
export interface ApiConversationSummary {
  id: string
  type: 'LOAN' | 'TRADE'
  partner: ApiChatPartner
  book: ApiChatBook
  unreadCount: number
  lastMessage: Omit<ApiChatMessage, 'id'>
}
export interface ApiConversation {
  id: string
  type: 'LOAN' | 'TRADE'
  /** `null` nas conversas de troca. */
  myRole: 'LENDER' | 'BORROWER' | null
  partner: ApiChatPartner
  loan: { status: 'APPROVED'; loanDays: number; book: ApiChatBook } | null
  /** Só nas conversas de troca (match-troca). */
  trade: { myBook: ApiChatBook; partnerBook: ApiChatBook } | null
  unreadCount: number
  messages: ApiChatMessage[]
}
