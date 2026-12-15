import type { TradeBook, TradeLike } from '../../entities/trade-like.entity.js';
import type { TradeMatchView } from '../../gateways/trade-views.js';
export interface LikeTradeBookGateway {
  findBook(bookId: string): Promise<TradeBook | null>;
  hasLiked(bookId: string, likerId: string): Promise<boolean>;
  /**
   * Grava a curtida e, quando há curtida recíproca (RN-08 a RN-10), o match e
   * a conversa, na mesma transação. Devolve o match criado ou `null`.
   */
  saveLike(input: {
    like: TradeLike;
    replyToLikeId: string | null;
    matchId: string;
    conversationId: string;
    messageId: string;
    now: Date;
  }): Promise<TradeMatchView | null>;
}
