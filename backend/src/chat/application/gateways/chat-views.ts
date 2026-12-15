export interface ChatPartnerView {
  id: string;
  name: string;
  photoUrl: string | null;
}
export interface ChatBookView {
  id: string;
  title: string;
  coverUrl: string;
}
export interface MessageView {
  id: string;
  kind: 'TEXT' | 'LOAN_APPROVED' | 'TRADE_MATCHED';
  text: string | null;
  sentAt: string;
  fromMe: boolean;
}
export type ConversationType = 'LOAN' | 'TRADE';
export interface ConversationSummaryView {
  id: string;
  type: ConversationType;
  partner: ChatPartnerView;
  /** No empréstimo, o livro emprestado; na troca, o livro da outra pessoa. */
  book: ChatBookView;
  unreadCount: number;
  lastMessage: Omit<MessageView, 'id'>;
}
export interface ConversationView {
  id: string;
  type: ConversationType;
  /** Só no empréstimo; `null` na troca. */
  myRole: 'LENDER' | 'BORROWER' | null;
  partner: ChatPartnerView;
  loan: { status: 'APPROVED'; loanDays: number; book: ChatBookView } | null;
  /** Só na troca (spec `match-troca`); `null` no empréstimo. */
  trade: { myBook: ChatBookView; partnerBook: ChatBookView } | null;
  unreadCount: number;
  messages: MessageView[];
}
