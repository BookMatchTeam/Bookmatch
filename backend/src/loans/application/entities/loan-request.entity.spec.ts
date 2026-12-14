import { describe, expect, it } from 'vitest';
import { LoanRequest, type LoanBook } from './loan-request.entity.js';

const now = new Date('2026-12-14T15:00:00Z');
const book: LoanBook = {
  id: 'book',
  ownerId: 'owner',
  status: 'AVAILABLE',
  deletedAt: null,
  loanDays: 30,
  shareTypes: ['LOAN', 'TRADE'],
};
function request(overrides: Partial<LoanBook> = {}, requesterId = 'borrower') {
  return LoanRequest.request({
    id: 'request',
    requesterId,
    book: { ...book, ...overrides },
    now,
  });
}

describe('LoanRequest', () => {
  it('nasce pendente, não visto e sem prazo fixado, mesmo com outras formas ou outra cidade', () => {
    expect(request().snapshot).toEqual({
      id: 'request',
      bookId: 'book',
      requesterId: 'borrower',
      status: 'PENDING',
      seenAt: null,
      loanDays: null,
      approvedAt: null,
      closedAt: null,
      createdAt: now,
    });
  });
  it.each(['PAUSED', 'LENT'] as const)('recusa livro %s', (status) => {
    expect(() => request({ status })).toThrow(
      expect.objectContaining({
        code: 'BOOK_NOT_AVAILABLE',
        kind: 'not_found',
      }),
    );
  });
  it('recusa livro removido', () => {
    expect(() => request({ deletedAt: now })).toThrow(
      expect.objectContaining({ code: 'BOOK_NOT_AVAILABLE' }),
    );
  });
  it('recusa o próprio livro', () => {
    expect(() => request({}, 'owner')).toThrow(
      expect.objectContaining({ code: 'CANNOT_REQUEST_OWN_BOOK' }),
    );
  });
  it('recusa livro sem empréstimo', () => {
    expect(() => request({ shareTypes: ['TRADE'] })).toThrow(
      expect.objectContaining({ code: 'BOOK_NOT_FOR_LOAN' }),
    );
  });
  it('fixa o prazo atual na aprovação e não aprova de novo', () => {
    const loan = request();
    loan.approve({ ...book, loanDays: 21 }, now);
    expect(loan.snapshot).toMatchObject({
      status: 'APPROVED',
      loanDays: 21,
      approvedAt: now,
    });
    expect(() => loan.approve(book, now)).toThrow(
      expect.objectContaining({ code: 'LOAN_REQUEST_NOT_PENDING' }),
    );
  });
  it('não aprova pedido encerrado nem livro indisponível', () => {
    const closed = LoanRequest.restore({
      ...request().snapshot,
      status: 'CLOSED',
      closedAt: now,
    });
    expect(() => closed.approve(book, now)).toThrow(
      expect.objectContaining({ code: 'LOAN_REQUEST_NOT_PENDING' }),
    );
    expect(() => request().approve({ ...book, status: 'PAUSED' }, now)).toThrow(
      expect.objectContaining({ code: 'BOOK_NOT_AVAILABLE', kind: 'conflict' }),
    );
  });
});
