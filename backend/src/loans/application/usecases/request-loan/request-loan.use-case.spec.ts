import { describe, expect, it } from 'vitest';
import type {
  LoanBook,
  LoanRequest,
} from '../../entities/loan-request.entity.js';
import { FixedClock } from '../../../../shared/testing/fixed-clock.js';
import { FixedIdGenerator } from '../../../../shared/testing/fixed-id-generator.js';
import type {
  RequestLoanGateway,
  RequestLoanSnapshot,
} from './request-loan.gateway.js';
import { RequestLoanUseCase } from './request-loan.use-case.js';

const now = new Date('2026-12-14T15:00:00Z');
const book: LoanBook = {
  id: 'book',
  ownerId: 'owner',
  status: 'AVAILABLE',
  deletedAt: null,
  shareTypes: ['LOAN', 'TRADE'],
  loanDays: 30,
};

/** Simula a transação: entrega o estado e guarda o que `decide` devolver. */
class InMemoryRequestLoanGateway implements RequestLoanGateway {
  saved: LoanRequest[] = [];
  calls: { bookId: string; requesterId: string }[] = [];
  constructor(private readonly snapshot: RequestLoanSnapshot) {}
  async requestWithLockedBook(
    bookId: string,
    requesterId: string,
    decide: (snapshot: RequestLoanSnapshot) => LoanRequest,
  ): Promise<LoanRequest> {
    this.calls.push({ bookId, requesterId });
    const request = decide(this.snapshot);
    this.saved.push(request);
    return request;
  }
}

function setup(snapshot: RequestLoanSnapshot) {
  const gateway = new InMemoryRequestLoanGateway(snapshot);
  const useCase = new RequestLoanUseCase(
    gateway,
    new FixedIdGenerator('request'),
    new FixedClock(now),
  );
  return { gateway, useCase };
}

describe('RequestLoanUseCase', () => {
  it('grava o pedido pendente com a sessão, o relógio e o ID recebidos (RN-01, RN-07)', async () => {
    const { gateway, useCase } = setup({ book, alreadyRequested: false });

    await expect(
      useCase.execute({ userId: 'borrower', bookId: 'book' }),
    ).resolves.toEqual({
      id: 'request',
      bookId: 'book',
      status: 'PENDING',
      createdAt: now.toISOString(),
    });
    expect(gateway.calls).toEqual([
      { bookId: 'book', requesterId: 'borrower' },
    ]);
    expect(gateway.saved[0].snapshot).toMatchObject({
      requesterId: 'borrower',
      status: 'PENDING',
      seenAt: null,
    });
  });

  it('recusa livro inexistente sem gravar (RN-03)', async () => {
    const { gateway, useCase } = setup({ book: null, alreadyRequested: false });

    await expect(
      useCase.execute({ userId: 'borrower', bookId: 'missing' }),
    ).rejects.toMatchObject({ code: 'BOOK_NOT_AVAILABLE', kind: 'not_found' });
    expect(gateway.saved).toEqual([]);
  });

  it('recusa um segundo pedido mesmo com o livro já emprestado (RN-06, CA-06)', async () => {
    const { gateway, useCase } = setup({
      book: { ...book, status: 'LENT' },
      alreadyRequested: true,
    });

    await expect(
      useCase.execute({ userId: 'borrower', bookId: 'book' }),
    ).rejects.toMatchObject({ code: 'LOAN_ALREADY_REQUESTED', kind: 'conflict' });
    expect(gateway.saved).toEqual([]);
  });

  it.each([
    [{ status: 'PAUSED' as const }, 'BOOK_NOT_AVAILABLE'],
    [{ deletedAt: now }, 'BOOK_NOT_AVAILABLE'],
    [{ ownerId: 'borrower' }, 'CANNOT_REQUEST_OWN_BOOK'],
    [{ shareTypes: ['TRADE' as const] }, 'BOOK_NOT_FOR_LOAN'],
  ])('aplica as regras do livro lido com a trava: %o', async (change, code) => {
    const { gateway, useCase } = setup({
      book: { ...book, ...change },
      alreadyRequested: false,
    });

    await expect(
      useCase.execute({ userId: 'borrower', bookId: 'book' }),
    ).rejects.toMatchObject({ code });
    expect(gateway.saved).toEqual([]);
  });
});
