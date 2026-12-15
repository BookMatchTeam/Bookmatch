import { describe, expect, it } from 'vitest';
import { FixedClock } from '../../../../shared/testing/fixed-clock.js';
import type { MarkLoanRequestsAsSeenGateway } from './mark-loan-requests-as-seen.gateway.js';
import { MarkLoanRequestsAsSeenUseCase } from './mark-loan-requests-as-seen.use-case.js';

const now = new Date('2026-12-14T15:00:00Z');

class InMemoryMarkSeenGateway implements MarkLoanRequestsAsSeenGateway {
  calls: unknown[] = [];
  constructor(private readonly ownsBook: boolean) {}
  async markSeen(
    userId: string,
    bookId: string,
    requestIds: readonly string[],
    at: Date,
  ): Promise<boolean> {
    this.calls.push({ userId, bookId, requestIds, at });
    return this.ownsBook;
  }
}

describe('MarkLoanRequestsAsSeenUseCase', () => {
  it('marca só os pedidos mostrados na abertura, sem repetir IDs (RN-18)', async () => {
    const gateway = new InMemoryMarkSeenGateway(true);

    await new MarkLoanRequestsAsSeenUseCase(
      gateway,
      new FixedClock(now),
    ).execute({
      userId: 'owner',
      bookId: 'book',
      requestIds: ['a', 'b', 'a'],
    });

    expect(gateway.calls).toEqual([
      { userId: 'owner', bookId: 'book', requestIds: ['a', 'b'], at: now },
    ]);
  });

  it('responde BOOK_NOT_FOUND para livro de outra pessoa ou removido (RN-19)', async () => {
    await expect(
      new MarkLoanRequestsAsSeenUseCase(
        new InMemoryMarkSeenGateway(false),
        new FixedClock(now),
      ).execute({ userId: 'clara', bookId: 'book', requestIds: ['a'] }),
    ).rejects.toMatchObject({ code: 'BOOK_NOT_FOUND', kind: 'not_found' });
  });
});
