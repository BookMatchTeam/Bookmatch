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

/** Aviso em tempo real de que a conversa do match foi aberta (RN-21). */
export interface TradeMatchedNotifier {
  /** Não lança: uma falha no aviso não desfaz o match. */
  conversationOpened(input: {
    conversationId: string;
    participantIds: readonly string[];
  }): void;
}
