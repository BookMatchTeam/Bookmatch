/** Formatos de leitura das rotas de troca (spec `match-troca`). */
export interface TradeBookView {
  id: string;
  title: string;
  coverUrl: string;
}
export interface TradePersonView {
  id: string;
  name: string;
  photoUrl: string | null;
}
export interface ReceivedTradeLikeView {
  id: string;
  createdAt: string;
  book: TradeBookView;
  liker: TradePersonView;
  /** Livros de troca de quem curtiu que o usuário ainda pode curtir (RN-18). */
  likerTradeBookCount: number;
}
export interface TradeMatchView {
  conversationId: string;
  partner: TradePersonView;
  /** Livro do usuário da sessão, que a outra pessoa curtiu. */
  myBook: TradeBookView;
  /** Livro da outra pessoa, que o usuário curtiu. */
  partnerBook: TradeBookView;
}
/** Livro da estante de troca, no mesmo formato do feed da home. */
export interface ShelfBookView {
  id: string;
  title: string;
  author: string;
  condition: string;
  shareTypes: string[];
  loanDays: number | null;
  photos: {
    id: string;
    role: string;
    width: number;
    height: number;
    url: string;
  }[];
  owner: { id: string; name: string };
  createdAt: string;
}
