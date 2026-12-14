import { describe, expect, it } from 'vitest';
import { FixedClock } from '../../../../shared/testing/fixed-clock.js';
import { FixedIdGenerator } from '../../../../shared/testing/fixed-id-generator.js';
import type {
  MessageSentNotifier,
  SendMessageGateway,
} from './send-message.gateway.js';
import { SendMessageUseCase } from './send-message.use-case.js';

const now = new Date('2026-12-14T15:00:00Z');

class InMemorySendGateway implements SendMessageGateway {
  calls: unknown[] = [];
  constructor(private readonly participantIds: string[] | null) {}
  async sendMessage(input: Parameters<SendMessageGateway['sendMessage']>[0]) {
    this.calls.push(input);
    if (!this.participantIds?.includes(input.userId)) return null;
    return {
      message: {
        id: input.id,
        text: input.text,
        sentAt: input.now,
        senderId: input.userId,
      },
      participantIds: this.participantIds,
    };
  }
}

class SpyNotifier implements MessageSentNotifier {
  events: unknown[] = [];
  messageSent(input: Parameters<MessageSentNotifier['messageSent']>[0]): void {
    this.events.push(input);
  }
}

function setup(participantIds: string[] | null = ['clara', 'bia']) {
  const gateway = new InMemorySendGateway(participantIds);
  const notifier = new SpyNotifier();
  const useCase = new SendMessageUseCase(
    gateway,
    notifier,
    new FixedIdGenerator('message'),
    new FixedClock(now),
  );
  return { gateway, notifier, useCase };
}

describe('SendMessageUseCase', () => {
  it('grava o texto sem espaços nas pontas e devolve a mensagem de quem enviou (RN-30)', async () => {
    const { gateway, useCase } = setup();

    await expect(
      useCase.execute({
        userId: 'clara',
        conversationId: 'conversation',
        text: '  Oi  ',
      }),
    ).resolves.toEqual({
      id: 'message',
      kind: 'TEXT',
      text: 'Oi',
      sentAt: now.toISOString(),
      fromMe: true,
    });
    expect(gateway.calls).toEqual([
      {
        id: 'message',
        userId: 'clara',
        conversationId: 'conversation',
        text: 'Oi',
        now,
      },
    ]);
  });

  it('avisa os participantes em tempo real depois de gravar', async () => {
    const { notifier, useCase } = setup();

    await useCase.execute({
      userId: 'clara',
      conversationId: 'conversation',
      text: 'Oi',
    });

    expect(notifier.events).toEqual([
      {
        conversationId: 'conversation',
        message: { id: 'message', text: 'Oi', sentAt: now, senderId: 'clara' },
        participantIds: ['clara', 'bia'],
      },
    ]);
  });

  it('valida o texto antes de gravar (RN-30)', async () => {
    const { gateway, notifier, useCase } = setup();

    await expect(
      useCase.execute({ userId: 'clara', conversationId: 'c', text: ' ' }),
    ).rejects.toMatchObject({ code: 'INVALID_MESSAGE_TEXT' });
    expect(gateway.calls).toEqual([]);
    expect(notifier.events).toEqual([]);
  });

  it('não escreve nem avisa em conversa de outras pessoas (RN-28)', async () => {
    const { notifier, useCase } = setup();

    await expect(
      useCase.execute({
        userId: 'joao',
        conversationId: 'conversation',
        text: 'Oi',
      }),
    ).rejects.toMatchObject({ code: 'CONVERSATION_NOT_FOUND' });
    expect(notifier.events).toEqual([]);
  });
});
