import { describe, expect, it } from 'vitest';
import { RealtimeHub } from '../../../shared/infra/realtime/realtime-hub.js';
import { RealtimeLoanApprovedNotifier } from './realtime-loan-approved.notifier.js';

describe('RealtimeLoanApprovedNotifier', () => {
  it('avisa cada participante que a conversa foi criada', () => {
    const hub = new RealtimeHub();
    const received: Record<string, unknown[]> = { owner: [], clara: [] };
    for (const userId of ['owner', 'clara'])
      hub.add(userId, { send: (data) => received[userId].push(JSON.parse(data)) });

    new RealtimeLoanApprovedNotifier(hub).conversationOpened({
      conversationId: 'conversation',
      participantIds: ['owner', 'clara'],
    });

    const event = { type: 'conversation.created', conversationId: 'conversation' };
    expect(received).toEqual({ owner: [event], clara: [event] });
  });
});
