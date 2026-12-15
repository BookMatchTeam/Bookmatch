import { describe, expect, it } from 'vitest';
import { RealtimeHub } from '../../../shared/infra/realtime/realtime-hub.js';
import { RealtimeMessageSentNotifier } from './realtime-message-sent.notifier.js';

describe('RealtimeMessageSentNotifier', () => {
  it('entrega a mensagem a cada participante com o fromMe dele', () => {
    const hub = new RealtimeHub();
    const received: Record<string, unknown[]> = { clara: [], bia: [] };
    for (const userId of ['clara', 'bia'])
      hub.add(userId, { send: (data) => received[userId].push(JSON.parse(data)) });

    new RealtimeMessageSentNotifier(hub).messageSent({
      conversationId: 'conversation',
      message: {
        id: 'message',
        text: 'Oi',
        sentAt: new Date('2026-12-14T15:00:00Z'),
        senderId: 'clara',
      },
      participantIds: ['clara', 'bia'],
    });

    const event = (fromMe: boolean) => ({
      type: 'message.created',
      conversationId: 'conversation',
      message: {
        id: 'message',
        kind: 'TEXT',
        text: 'Oi',
        sentAt: '2026-12-14T15:00:00.000Z',
        fromMe,
      },
    });
    expect(received).toEqual({ clara: [event(true)], bia: [event(false)] });
  });
});
