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
  kind: 'TEXT' | 'LOAN_APPROVED'
  text: string | null
  sentAt: string
  fromMe: boolean
}
export interface ApiConversationSummary {
  id: string
  type: 'LOAN'
  partner: ApiChatPartner
  book: ApiChatBook
  unreadCount: number
  lastMessage: Omit<ApiChatMessage, 'id'>
}
export interface ApiConversation {
  id: string
  type: 'LOAN'
  myRole: 'LENDER' | 'BORROWER'
  partner: ApiChatPartner
  loan: { status: 'APPROVED'; loanDays: number; book: ApiChatBook }
  unreadCount: number
  messages: ApiChatMessage[]
}
