import { describe, expect, it } from 'vitest';
import { RealtimeHub } from '../../../shared/infra/realtime/realtime-hub.js';
import { RealtimeTradeMatchedNotifier } from './realtime-trade-matched.notifier.js';

describe('RealtimeTradeMatchedNotifier', () => {
  it('avisa cada participante que a conversa do match foi criada', () => {
    const hub = new RealtimeHub();
    const received: Record<string, unknown[]> = { clara: [], bia: [] };
    for (const userId of ['clara', 'bia'])
      hub.add(userId, {
        send: (data) => received[userId].push(JSON.parse(data)),
      });

    new RealtimeTradeMatchedNotifier(hub).conversationOpened({
      conversationId: 'conversation',
      participantIds: ['clara', 'bia'],
    });

    const event = {
      type: 'conversation.created',
      conversationId: 'conversation',
    };
    expect(received).toEqual({ clara: [event], bia: [event] });
  });
});
