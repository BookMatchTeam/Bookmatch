import { describe, expect, it, vi } from 'vitest';
import { FixedClock } from '../../../../shared/testing/fixed-clock.js';
import { TradeLike } from '../../entities/trade-like.entity.js';
import { DismissTradeLikeUseCase } from './dismiss-trade-like.use-case.js';

const now = new Date('2026-12-14T15:00:00Z');
function pending() {
  return TradeLike.restore({
    id: 'like',
    bookId: 'book',
    likerId: 'clara',
    status: 'PENDING',
    matchedAt: null,
    dismissedAt: null,
    createdAt: now,
  });
}

describe('DismissTradeLikeUseCase', () => {
  it('não revela curtida de outra pessoa', async () => {
    const gateway = {
      findReceivedLike: vi.fn().mockResolvedValue(null),
      saveDismissal: vi.fn(),
    };
    await expect(
      new DismissTradeLikeUseCase(gateway, new FixedClock(now)).execute({
        userId: 'bia',
        likeId: 'like',
      }),
    ).rejects.toMatchObject({ code: 'TRADE_LIKE_NOT_FOUND' });
    expect(gateway.findReceivedLike).toHaveBeenCalledWith('like', 'bia');
    expect(gateway.saveDismissal).not.toHaveBeenCalled();
  });

  it('grava a dispensa com o horário do relógio', async () => {
    const gateway = {
      findReceivedLike: vi.fn().mockResolvedValue(pending()),
      saveDismissal: vi.fn().mockResolvedValue(true),
    };
    await new DismissTradeLikeUseCase(gateway, new FixedClock(now)).execute({
      userId: 'bia',
      likeId: 'like',
    });
    expect(
      (gateway.saveDismissal.mock.calls[0][0] as TradeLike).snapshot,
    ).toMatchObject({ status: 'DISMISSED', dismissedAt: now });
  });

  it('recusa quando outra escrita mudou a curtida antes', async () => {
    const gateway = {
      findReceivedLike: vi.fn().mockResolvedValue(pending()),
      saveDismissal: vi.fn().mockResolvedValue(false),
    };
    await expect(
      new DismissTradeLikeUseCase(gateway, new FixedClock(now)).execute({
        userId: 'bia',
        likeId: 'like',
      }),
    ).rejects.toMatchObject({ code: 'TRADE_LIKE_NOT_FOUND' });
  });
});
