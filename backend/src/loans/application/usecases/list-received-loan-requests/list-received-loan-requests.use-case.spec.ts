import { describe, expect, it } from 'vitest';
import type { ReceivedLoansView } from '../../gateways/loan-views.js';
import type { ListReceivedLoanRequestsGateway } from './list-received-loan-requests.gateway.js';
import { ListReceivedLoanRequestsUseCase } from './list-received-loan-requests.use-case.js';

describe('ListReceivedLoanRequestsUseCase', () => {
  it('lista os pedidos recebidos pelo usuário da sessão (RN-15, RN-27)', async () => {
    const view: ReceivedLoansView = {
      newCount: 2,
      items: [
        {
          book: { id: 'book', title: 'Torto arado', loanDays: 30, coverUrl: '/c' },
          pendingCount: 3,
          newCount: 2,
          latestRequesters: [{ id: 'clara', name: 'Clara', photoUrl: null }],
        },
      ],
    };
    const calls: string[] = [];
    const gateway: ListReceivedLoanRequestsGateway = {
      listReceived: async (userId) => {
        calls.push(userId);
        return view;
      },
    };

    await expect(
      new ListReceivedLoanRequestsUseCase(gateway).execute({ userId: 'owner' }),
    ).resolves.toEqual(view);
    expect(calls).toEqual(['owner']);
  });
});
