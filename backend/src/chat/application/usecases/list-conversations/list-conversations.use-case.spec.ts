import { describe, expect, it } from 'vitest';
import type { ConversationSummaryView } from '../../gateways/chat-views.js';
import type { ListConversationsGateway } from './list-conversations.gateway.js';
import { ListConversationsUseCase } from './list-conversations.use-case.js';

describe('ListConversationsUseCase', () => {
  it('lista as conversas do usuário da sessão em `items` (RN-33)', async () => {
    const summary: ConversationSummaryView = {
      id: 'conversation',
      type: 'LOAN',
      partner: { id: 'bia', name: 'Bia Martins', photoUrl: null },
      book: { id: 'book', title: 'Torto arado', coverUrl: '/c' },
      unreadCount: 1,
      lastMessage: {
        kind: 'LOAN_APPROVED',
        text: null,
        sentAt: '2026-12-14T16:00:00.000Z',
        fromMe: false,
      },
    };
    const calls: string[] = [];
    const gateway: ListConversationsGateway = {
      listConversations: async (userId) => {
        calls.push(userId);
        return [summary];
      },
    };

    await expect(
      new ListConversationsUseCase(gateway).execute({ userId: 'clara' }),
    ).resolves.toEqual({ items: [summary] });
    expect(calls).toEqual(['clara']);
  });
});
