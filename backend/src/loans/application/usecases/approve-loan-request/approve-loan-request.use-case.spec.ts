import { describe, expect, it, vi } from 'vitest';
import { ApproveLoanRequestUseCase } from './approve-loan-request.use-case.js';
import { LoanRequest } from '../../entities/loan-request.entity.js';
import { FixedClock } from '../../../../shared/testing/fixed-clock.js';
import { FixedIdGenerator } from '../../../../shared/testing/fixed-id-generator.js';
const now = new Date('2026-12-14T15:00:00Z');
const book = {
  id: 'book',
  ownerId: 'owner',
  status: 'AVAILABLE',
  deletedAt: null,
  shareTypes: ['LOAN'],
  loanDays: 30,
};

describe('ApproveLoanRequestUseCase', () => {
  it('não expõe um pedido de outra pessoa', async () => {
    const gateway = {
      findApproval: vi.fn().mockResolvedValue(null),
      approveRequest: vi.fn(),
    };
    const useCase = new ApproveLoanRequestUseCase(
      gateway,
      new FixedIdGenerator(),
      new FixedClock(now),
    );
    await expect(
      useCase.execute({ userId: 'stranger', requestId: 'request' }),
    ).rejects.toMatchObject({ code: 'LOAN_REQUEST_NOT_FOUND' });
    expect(gateway.approveRequest).not.toHaveBeenCalled();
  });
  it('envia a aprovação com o prazo fixado e os IDs da conversa e mensagem', async () => {
    const request = LoanRequest.request({
      id: 'request',
      requesterId: 'borrower',
      book,
      now,
    });
    const gateway = {
      findApproval: vi.fn().mockResolvedValue({ request, book }),
      approveRequest: vi.fn().mockResolvedValue(undefined),
    };
    const useCase = new ApproveLoanRequestUseCase(
      gateway,
      new FixedIdGenerator('conversation', 'message'),
      new FixedClock(now),
    );
    await expect(
      useCase.execute({ userId: 'owner', requestId: 'request' }),
    ).resolves.toEqual({ conversationId: 'conversation' });
    expect(gateway.approveRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        conversationId: 'conversation',
        messageId: 'message',
        now,
      }),
    );
    expect(request.snapshot).toMatchObject({
      status: 'APPROVED',
      loanDays: 30,
    });
  });
});
