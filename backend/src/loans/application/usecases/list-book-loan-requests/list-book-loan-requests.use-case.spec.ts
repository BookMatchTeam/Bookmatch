import { describe, expect, it } from 'vitest';
import type { BookLoansView } from '../../gateways/loan-views.js';
import type { ListBookLoanRequestsGateway } from './list-book-loan-requests.gateway.js';
import { ListBookLoanRequestsUseCase } from './list-book-loan-requests.use-case.js';

const view: BookLoansView = {
  book: { id: 'book', title: 'Torto arado', loanDays: 30, coverUrl: '/c' },
  items: [],
};

class InMemoryGateway implements ListBookLoanRequestsGateway {
  calls: [string, string][] = [];
  constructor(private readonly result: BookLoansView | null) {}
  async listBookRequests(userId: string, bookId: string) {
    this.calls.push([userId, bookId]);
    return this.result;
  }
}

describe('ListBookLoanRequestsUseCase', () => {
  it('devolve os pedidos do livro do dono, inclusive lista vazia (RN-16, RN-19)', async () => {
    const gateway = new InMemoryGateway(view);

    await expect(
      new ListBookLoanRequestsUseCase(gateway).execute({
        userId: 'owner',
        bookId: 'book',
      }),
    ).resolves.toEqual(view);
    expect(gateway.calls).toEqual([['owner', 'book']]);
  });

  it('responde BOOK_NOT_FOUND quando o livro não é da sessão ou foi removido (RN-19)', async () => {
    await expect(
      new ListBookLoanRequestsUseCase(new InMemoryGateway(null)).execute({
        userId: 'clara',
        bookId: 'book',
      }),
    ).rejects.toMatchObject({ code: 'BOOK_NOT_FOUND', kind: 'not_found' });
  });
});
