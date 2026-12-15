export type DealType = 'trade' | 'loan' | 'donation'

export interface ChatBook {
  title: string
  photo: string
}

export interface ChatPartner {
  photoUrl?: string | null
  id: string
  name: string
}

/** Negociação que originou a conversa, fixada no topo do chat. */
export interface Deal {
  type: DealType
  /** Etapa atual, por exemplo "Combinando a entrega". */
  status: string
  /** Livro do match. */
  book: ChatBook
  /** Livro do usuário oferecido em troca, só nas trocas. */
  offeredBook?: ChatBook
  /** Linha de apoio do card, por exemplo "pelo seu Memórias póstumas". */
  detail: string
}

export type ChatMessage =
  | {
      id: string
      kind: 'loan-approved'
      sentAt: string
      myRole: 'LENDER' | 'BORROWER'
      loanDays: number
      partnerName: string
      bookTitle: string
    }
  | {
      id: string
      kind: 'text'
      text: string
      /** Data e hora em ISO 8601. */
      sentAt: string
      fromMe: boolean
    }
  | {
      id: string
      /** Aviso do sistema de que as duas pessoas deram match. */
      kind: 'match'
      sentAt: string
    }
  | {
      id: string
      /** Mensagem automática do match de troca (match-troca RN-14). */
      kind: 'trade-matched'
      sentAt: string
      partnerName: string
      myBookTitle: string
      partnerBookTitle: string
    }

export interface Conversation {
  id: string
  partner: ChatPartner
  deal: Deal
  unreadCount: number
  messages: ChatMessage[]
}

export interface ConversationSummary {
  id: string
  partner: ChatPartner
  dealType: DealType
  book: ChatBook
  unreadCount: number
  lastMessage: {
    text: string
    sentAt: string
    fromMe: boolean
  }
}

export interface SendMessageInput {
  conversationId: string
  text: string
}

/** Match de troca que abre uma conversa de exemplo (match-troca RN-23). */
export interface ExampleTradeMatch {
  partner: ChatPartner
  myBook: ChatBook
  partnerBook: ChatBook
}

/** Aprovação de exemplo que abre uma conversa de exemplo (emprestimo-livro RN-37). */
export interface ExampleLoanApproval {
  partner: ChatPartner
  book: ChatBook
  loanDays: number
}
