import type { TradeMatchView } from '../../gateways/trade-views.js';
export interface LikeTradeBookOutput {
  id: string;
  bookId: string;
  createdAt: string;
  /** `null` quando a curtida ficou pendente, sem match (RN-10). */
  match: TradeMatchView | null;
}
