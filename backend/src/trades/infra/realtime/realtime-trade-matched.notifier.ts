import type { TradeMatchedNotifier } from '../../application/usecases/like-trade-book/like-trade-book.gateway.js';
import type { RealtimeHub } from '../../../shared/infra/realtime/realtime-hub.js';

/** Publica `conversation.created` para os dois participantes (ADR-014). */
export class RealtimeTradeMatchedNotifier implements TradeMatchedNotifier {
  constructor(private readonly hub: RealtimeHub) {}

  conversationOpened(input: {
    conversationId: string;
    participantIds: readonly string[];
  }): void {
    for (const userId of input.participantIds)
      this.hub.publish(userId, {
        type: 'conversation.created',
        conversationId: input.conversationId,
      });
  }
}
