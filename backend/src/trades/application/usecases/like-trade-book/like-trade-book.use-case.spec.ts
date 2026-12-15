import { describe, expect, it, vi } from 'vitest';
import { FixedClock } from '../../../../shared/testing/fixed-clock.js';
import { FixedIdGenerator } from '../../../../shared/testing/fixed-id-generator.js';
import type { TradeLike } from '../../entities/trade-like.entity.js';
import { LikeTradeBookUseCase } from './like-trade-book.use-case.js';

const now = new Date('2026-12-14T15:00:00Z');
const book = {
  id: 'dom-casmurro',
  ownerId: 'bia',
  status: 'AVAILABLE',
  deletedAt: null,
  shareTypes: ['TRADE'],
};
const match = {
  conversationId: 'conversation',
  partner: { id: 'bia', name: 'Bia Martins', photoUrl: null },
  myBook: { id: 'memorias', title: 'Memórias póstumas', coverUrl: '/c' },
  partnerBook: { id: 'dom-casmurro', title: 'Dom Casmurro', coverUrl: '/d' },
};

function setup(overrides: Partial<Record<string, unknown>> = {}) {
  const gateway = {
    findBook: vi.fn().mockResolvedValue(book),
    hasLiked: vi.fn().mockResolvedValue(false),
    saveLike: vi.fn().mockResolvedValue(null),
    ...overrides,
  };
  const notifier = { conversationOpened: vi.fn() };
  const useCase = new LikeTradeBookUseCase(
    gateway,
    notifier,
    new FixedIdGenerator('like', 'match', 'conversation', 'message'),
    new FixedClock(now),
  );
  return { gateway, notifier, useCase };
}

describe('LikeTradeBookUseCase', () => {
  it('recusa livro inexistente antes de gravar', async () => {
    const { gateway, useCase } = setup({
      findBook: vi.fn().mockResolvedValue(null),
    });
    await expect(
      useCase.execute({ userId: 'clara', bookId: 'missing' }),
    ).rejects.toMatchObject({ code: 'BOOK_NOT_AVAILABLE' });
    expect(gateway.saveLike).not.toHaveBeenCalled();
  });

  it('valida o livro pela entidade antes de consultar curtidas', async () => {
    const { gateway, useCase } = setup();
    await expect(
      useCase.execute({ userId: 'bia', bookId: 'dom-casmurro' }),
    ).rejects.toMatchObject({ code: 'CANNOT_LIKE_OWN_BOOK' });
    expect(gateway.hasLiked).not.toHaveBeenCalled();
  });

  it('recusa a segunda curtida do mesmo livro', async () => {
    const { gateway, useCase } = setup({
      hasLiked: vi.fn().mockResolvedValue(true),
    });
    await expect(
      useCase.execute({ userId: 'clara', bookId: 'dom-casmurro' }),
    ).rejects.toMatchObject({ code: 'TRADE_ALREADY_LIKED' });
    expect(gateway.saveLike).not.toHaveBeenCalled();
  });

  it('grava a curtida pendente e responde sem match', async () => {
    const { gateway, useCase } = setup();
    await expect(
      useCase.execute({ userId: 'clara', bookId: 'dom-casmurro' }),
    ).resolves.toEqual({
      id: 'like',
      bookId: 'dom-casmurro',
      createdAt: now.toISOString(),
      match: null,
    });
    const saved = gateway.saveLike.mock.calls[0][0] as {
      like: TradeLike;
      replyToLikeId: string | null;
    };
    expect(saved).toMatchObject({
      replyToLikeId: null,
      matchId: 'match',
      conversationId: 'conversation',
      messageId: 'message',
      now,
    });
    expect(saved.like.snapshot).toMatchObject({
      likerId: 'clara',
      status: 'PENDING',
    });
  });

  it('repassa a curtida respondida e devolve o match criado', async () => {
    const { gateway, useCase } = setup({
      saveLike: vi.fn().mockResolvedValue(match),
    });
    await expect(
      useCase.execute({
        userId: 'clara',
        bookId: 'dom-casmurro',
        replyToLikeId: 'bia-like',
      }),
    ).resolves.toMatchObject({ match });
    expect(gateway.saveLike.mock.calls[0][0]).toMatchObject({
      replyToLikeId: 'bia-like',
    });
  });

  it('avisa os dois participantes da conversa aberta pelo match (RN-21)', async () => {
    const { notifier, useCase } = setup({
      saveLike: vi.fn().mockResolvedValue(match),
    });
    await useCase.execute({ userId: 'clara', bookId: 'dom-casmurro' });
    expect(notifier.conversationOpened).toHaveBeenCalledExactlyOnceWith({
      conversationId: 'conversation',
      participantIds: ['clara', 'bia'],
    });
  });

  it('não avisa ninguém quando a curtida fica pendente', async () => {
    const { notifier, useCase } = setup();
    await useCase.execute({ userId: 'clara', bookId: 'dom-casmurro' });
    expect(notifier.conversationOpened).not.toHaveBeenCalled();
  });
});
