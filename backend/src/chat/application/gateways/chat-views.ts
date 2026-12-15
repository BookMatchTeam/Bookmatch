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
  kind: 'TEXT' | 'LOAN_APPROVED';
  text: string | null;
  sentAt: string;
  fromMe: boolean;
}
export interface ConversationSummaryView {
  id: string;
  type: 'LOAN';
  partner: ChatPartnerView;
  book: ChatBookView;
  unreadCount: number;
  lastMessage: Omit<MessageView, 'id'>;
}
export interface ConversationView {
  id: string;
  type: 'LOAN';
  myRole: 'LENDER' | 'BORROWER';
  partner: ChatPartnerView;
  loan: { status: 'APPROVED'; loanDays: number; book: ChatBookView };
  unreadCount: number;
  messages: MessageView[];
}
