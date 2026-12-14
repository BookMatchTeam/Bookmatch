import { describe, expect, it, vi } from 'vitest';
import { RequestLoanUseCase } from './request-loan.use-case.js';
import { FixedClock } from '../../../../shared/testing/fixed-clock.js';
import { FixedIdGenerator } from '../../../../shared/testing/fixed-id-generator.js';
const now = new Date('2026-12-14T15:00:00Z');

describe('RequestLoanUseCase', () => {
  it('recusa livro inexistente antes de gravar', async () => {
    const gateway = {
      hasRequested: vi.fn().mockResolvedValue(false),
      findBook: vi.fn().mockResolvedValue(null),
      createRequest: vi.fn(),
    };
    const useCase = new RequestLoanUseCase(
      gateway,
      new FixedIdGenerator('id'),
      new FixedClock(now),
    );
    await expect(
      useCase.execute({ userId: 'borrower', bookId: 'missing' }),
    ).rejects.toMatchObject({ code: 'BOOK_NOT_AVAILABLE' });
    expect(gateway.createRequest).not.toHaveBeenCalled();
  });
  it('grava o pedido validado usando a sessão, o relógio e o ID recebidos', async () => {
    const gateway = {
      hasRequested: vi.fn().mockResolvedValue(false),
      findBook: vi.fn().mockResolvedValue({
        id: 'book',
        ownerId: 'owner',
        status: 'AVAILABLE',
        deletedAt: null,
        shareTypes: ['LOAN'],
        loanDays: 30,
      }),
      createRequest: vi.fn().mockResolvedValue(undefined),
    };
    const useCase = new RequestLoanUseCase(
      gateway,
      new FixedIdGenerator('id'),
      new FixedClock(now),
    );
    await expect(
      useCase.execute({ userId: 'borrower', bookId: 'book' }),
    ).resolves.toEqual({
      id: 'id',
      bookId: 'book',
      status: 'PENDING',
      createdAt: now.toISOString(),
    });
    expect(gateway.createRequest.mock.calls[0][0].snapshot.requesterId).toBe(
      'borrower',
    );
  });
});
