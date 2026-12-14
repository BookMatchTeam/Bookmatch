import { describe, expect, it } from 'vitest';
import { FixedClock } from '../../../../shared/testing/fixed-clock.js';
import type { MarkConversationAsReadGateway } from './mark-conversation-as-read.gateway.js';
import { MarkConversationAsReadUseCase } from './mark-conversation-as-read.use-case.js';

const now = new Date('2026-12-14T15:00:00Z');

class InMemoryGateway implements MarkConversationAsReadGateway {
  calls: unknown[] = [];
  constructor(private readonly participant: boolean) {}
  async markRead(userId: string, conversationId: string, at: Date) {
    this.calls.push({ userId, conversationId, at });
    return this.participant;
  }
}

describe('MarkConversationAsReadUseCase', () => {
  it('marca a conversa como lida no momento atual (RN-32)', async () => {
    const gateway = new InMemoryGateway(true);

    await new MarkConversationAsReadUseCase(
      gateway,
      new FixedClock(now),
    ).execute({ userId: 'clara', conversationId: 'conversation' });

    expect(gateway.calls).toEqual([
      { userId: 'clara', conversationId: 'conversation', at: now },
    ]);
  });

  it('responde CONVERSATION_NOT_FOUND a quem não participa (RN-28)', async () => {
    await expect(
      new MarkConversationAsReadUseCase(
        new InMemoryGateway(false),
        new FixedClock(now),
      ).execute({ userId: 'joao', conversationId: 'conversation' }),
    ).rejects.toMatchObject({ code: 'CONVERSATION_NOT_FOUND' });
  });
});
