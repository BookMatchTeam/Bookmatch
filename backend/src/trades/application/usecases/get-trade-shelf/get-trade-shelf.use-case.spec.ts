import { describe, expect, it, vi } from 'vitest';
import { GetTradeShelfUseCase } from './get-trade-shelf.use-case.js';

describe('GetTradeShelfUseCase', () => {
  it('responde TRADE_LIKE_NOT_FOUND para curtida indisponível', async () => {
    const gateway = { getShelf: vi.fn().mockResolvedValue(null) };
    await expect(
      new GetTradeShelfUseCase(gateway).execute({
        userId: 'bia',
        likeId: 'like',
      }),
    ).rejects.toMatchObject({ code: 'TRADE_LIKE_NOT_FOUND' });
    expect(gateway.getShelf).toHaveBeenCalledWith('like', 'bia');
  });
});
