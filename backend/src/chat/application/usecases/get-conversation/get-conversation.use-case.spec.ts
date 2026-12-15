import { describe, expect, it } from 'vitest';
import type { ConversationView } from '../../gateways/chat-views.js';
import type { GetConversationGateway } from './get-conversation.gateway.js';
import { GetConversationUseCase } from './get-conversation.use-case.js';

const view: ConversationView = {
  id: 'conversation',
  type: 'LOAN',
  myRole: 'BORROWER',
  partner: { id: 'bia', name: 'Bia Martins', photoUrl: null },
  loan: {
    status: 'APPROVED',
    loanDays: 30,
    book: { id: 'book', title: 'Torto arado', coverUrl: '/c' },
  },
  trade: null,
  unreadCount: 1,
  messages: [],
};

class InMemoryGateway implements GetConversationGateway {
  calls: [string, string][] = [];
  constructor(private readonly result: ConversationView | null) {}
  async getConversation(userId: string, conversationId: string) {
    this.calls.push([userId, conversationId]);
    return this.result;
  }
}

describe('GetConversationUseCase', () => {
  it('devolve a conversa a um participante (RN-28)', async () => {
    const gateway = new InMemoryGateway(view);

    await expect(
      new GetConversationUseCase(gateway).execute({
        userId: 'clara',
        conversationId: 'conversation',
      }),
    ).resolves.toEqual(view);
    expect(gateway.calls).toEqual([['clara', 'conversation']]);
  });

  it('responde CONVERSATION_NOT_FOUND a quem não participa (RN-28)', async () => {
    await expect(
      new GetConversationUseCase(new InMemoryGateway(null)).execute({
        userId: 'joao',
        conversationId: 'conversation',
      }),
    ).rejects.toMatchObject({ code: 'CONVERSATION_NOT_FOUND', kind: 'not_found' });
  });
});
