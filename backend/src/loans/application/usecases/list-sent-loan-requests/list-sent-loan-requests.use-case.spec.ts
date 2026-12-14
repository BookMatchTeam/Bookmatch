import { describe, expect, it } from 'vitest';
import type { SentLoansView } from '../../gateways/loan-views.js';
import type { ListSentLoanRequestsGateway } from './list-sent-loan-requests.gateway.js';
import { ListSentLoanRequestsUseCase } from './list-sent-loan-requests.use-case.js';

describe('ListSentLoanRequestsUseCase', () => {
  it('lista os pedidos feitos pelo usuário da sessão (RN-26)', async () => {
    const view: SentLoansView = {
      items: [
        {
          id: 'request',
          status: 'APPROVED',
          createdAt: '2026-12-14T15:00:00.000Z',
          book: { id: 'book', title: 'Torto arado', loanDays: 30, coverUrl: '/c' },
          owner: { id: 'owner', name: 'Bia Martins' },
          conversationId: 'conversation',
        },
      ],
    };
    const calls: string[] = [];
    const gateway: ListSentLoanRequestsGateway = {
      listSent: async (userId) => {
        calls.push(userId);
        return view;
      },
    };

    await expect(
      new ListSentLoanRequestsUseCase(gateway).execute({ userId: 'clara' }),
    ).resolves.toEqual(view);
    expect(calls).toEqual(['clara']);
  });
});
