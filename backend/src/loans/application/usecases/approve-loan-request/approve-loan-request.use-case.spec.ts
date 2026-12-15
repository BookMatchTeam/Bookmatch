import { describe, expect, it } from 'vitest';
import {
  LoanRequest,
  type LoanBook,
} from '../../entities/loan-request.entity.js';
import { FixedClock } from '../../../../shared/testing/fixed-clock.js';
import { FixedIdGenerator } from '../../../../shared/testing/fixed-id-generator.js';
import type {
  ApprovalSnapshot,
  ApproveLoanRequestGateway,
  LoanApprovedNotifier,
} from './approve-loan-request.gateway.js';
import { ApproveLoanRequestUseCase } from './approve-loan-request.use-case.js';

const requestedAt = new Date('2026-12-14T15:00:00Z');
const now = new Date('2026-12-14T16:00:00Z');
const book: LoanBook = {
  id: 'book',
  ownerId: 'owner',
  status: 'AVAILABLE',
  deletedAt: null,
  shareTypes: ['LOAN'],
  loanDays: 30,
};

function pending() {
  return LoanRequest.request({
    id: 'request',
    requesterId: 'borrower',
    book,
    now: requestedAt,
  });
}

class InMemoryApproveGateway implements ApproveLoanRequestGateway {
  saved: { request: LoanRequest; input: unknown }[] = [];
  constructor(private readonly snapshot: ApprovalSnapshot | null) {}
  async approveWithLockedBook(
    input: Parameters<ApproveLoanRequestGateway['approveWithLockedBook']>[0],
    decide: (snapshot: ApprovalSnapshot | null) => LoanRequest,
  ): Promise<void> {
    const request = decide(this.snapshot);
    this.saved.push({ request, input });
  }
}

class SpyNotifier implements LoanApprovedNotifier {
  events: unknown[] = [];
  conversationOpened(input: {
    conversationId: string;
    participantIds: readonly string[];
  }): void {
    this.events.push(input);
  }
}

function setup(snapshot: ApprovalSnapshot | null) {
  const gateway = new InMemoryApproveGateway(snapshot);
  const notifier = new SpyNotifier();
  const useCase = new ApproveLoanRequestUseCase(
    gateway,
    notifier,
    new FixedIdGenerator('conversation', 'message'),
    new FixedClock(now),
  );
  return { gateway, notifier, useCase };
}

describe('ApproveLoanRequestUseCase', () => {
  it('grava o pedido aprovado com o prazo do livro lido com a trava (RN-21)', async () => {
    const { gateway, useCase } = setup({
      request: pending(),
      book: { ...book, loanDays: 21 },
    });

    await expect(
      useCase.execute({ userId: 'owner', requestId: 'request' }),
    ).resolves.toEqual({ conversationId: 'conversation' });
    expect(gateway.saved).toHaveLength(1);
    expect(gateway.saved[0].input).toEqual({
      requestId: 'request',
      ownerId: 'owner',
      conversationId: 'conversation',
      messageId: 'message',
      now,
    });
    expect(gateway.saved[0].request.snapshot).toMatchObject({
      status: 'APPROVED',
      loanDays: 21,
      approvedAt: now,
    });
  });

  it('avisa os dois participantes que a conversa foi aberta', async () => {
    const { notifier, useCase } = setup({ request: pending(), book });

    await useCase.execute({ userId: 'owner', requestId: 'request' });

    expect(notifier.events).toEqual([
      { conversationId: 'conversation', participantIds: ['owner', 'borrower'] },
    ]);
  });

  it('não expõe pedido inexistente ou de livro de outra pessoa (RN-23)', async () => {
    const { gateway, notifier, useCase } = setup(null);

    await expect(
      useCase.execute({ userId: 'stranger', requestId: 'request' }),
    ).rejects.toMatchObject({ code: 'LOAN_REQUEST_NOT_FOUND' });
    expect(gateway.saved).toEqual([]);
    expect(notifier.events).toEqual([]);
  });

  it('recusa pedido que já não está pendente (RN-24)', async () => {
    const request = pending();
    request.approve(book, requestedAt);
    const { gateway, useCase } = setup({ request, book });

    await expect(
      useCase.execute({ userId: 'owner', requestId: 'request' }),
    ).rejects.toMatchObject({ code: 'LOAN_REQUEST_NOT_PENDING' });
    expect(gateway.saved).toEqual([]);
  });

  it.each([{ status: 'PAUSED' as const }, { status: 'LENT' as const }, { deletedAt: now }])(
    'recusa livro indisponível com 409: %o (RN-24)',
    async (change) => {
      const { gateway, useCase } = setup({
        request: pending(),
        book: { ...book, ...change },
      });

      await expect(
        useCase.execute({ userId: 'owner', requestId: 'request' }),
      ).rejects.toMatchObject({ code: 'BOOK_NOT_AVAILABLE', kind: 'conflict' });
      expect(gateway.saved).toEqual([]);
    },
  );
});
