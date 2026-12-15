import { describe, expect, it } from 'vitest';
import { TradeLike, type TradeBook } from './trade-like.entity.js';

const now = new Date('2026-12-14T15:00:00Z');
const later = new Date('2026-12-14T16:00:00Z');
const book: TradeBook = {
  id: 'dom-casmurro',
  ownerId: 'bia',
  status: 'AVAILABLE',
  deletedAt: null,
  shareTypes: ['TRADE'],
};
const claraBook: TradeBook = {
  id: 'memorias',
  ownerId: 'clara',
  status: 'AVAILABLE',
  deletedAt: null,
  shareTypes: ['LOAN', 'TRADE'],
};

function like(overrides: Partial<TradeBook> = {}, likerId = 'clara') {
  return TradeLike.like({
    id: 'like',
    likerId,
    book: { ...book, ...overrides },
    now,
  });
}

/** Curtida da Clara no Dom Casmurro da Bia, ainda pendente. */
function claraLike() {
  return like();
}

/** A Bia curte o livro da Clara, respondendo à curtida dela. */
function biaLike() {
  return TradeLike.like({
    id: 'bia-like',
    likerId: 'bia',
    book: claraBook,
    now: later,
  });
}

describe('TradeLike', () => {
  it('nasce pendente, sem match nem dispensa, mesmo com outras formas', () => {
    expect(
      like({ shareTypes: ['LOAN', 'TRADE', 'DONATION'] }).snapshot,
    ).toEqual({
      id: 'like',
      bookId: 'dom-casmurro',
      likerId: 'clara',
      status: 'PENDING',
      matchedAt: null,
      dismissedAt: null,
      createdAt: now,
    });
  });

  it.each([
    { status: 'PAUSED' },
    { status: 'LENT' },
    { deletedAt: now },
  ] as Partial<TradeBook>[])(
    'recusa livro indisponível ou removido: %o',
    (overrides) => {
      expect(() => like(overrides)).toThrow(
        expect.objectContaining({
          code: 'BOOK_NOT_AVAILABLE',
          kind: 'not_found',
        }),
      );
    },
  );

  it('recusa o próprio livro', () => {
    expect(() => like({}, 'bia')).toThrow(
      expect.objectContaining({
        code: 'CANNOT_LIKE_OWN_BOOK',
        kind: 'business_rule',
      }),
    );
  });

  it('recusa livro sem troca', () => {
    expect(() => like({ shareTypes: ['LOAN', 'DONATION'] })).toThrow(
      expect.objectContaining({
        code: 'BOOK_NOT_FOR_TRADE',
        kind: 'business_rule',
      }),
    );
  });

  it('dá match com a curtida pendente da outra pessoa em um livro seu', () => {
    const reciprocal = claraLike();
    const mine = biaLike();

    mine.matchWith(reciprocal, book, 'clara', later);

    expect(mine.snapshot).toMatchObject({
      status: 'MATCHED',
      matchedAt: later,
    });
    expect(reciprocal.snapshot).toMatchObject({
      status: 'MATCHED',
      matchedAt: later,
    });
  });

  it.each([
    ['já dispensada', () => dismissed(), book],
    ['de outra pessoa', () => like({}, 'rafael'), book],
    [
      'em livro de outra pessoa',
      () => claraLike(),
      { ...book, ownerId: 'joao' },
    ],
    ['em livro pausado', () => claraLike(), { ...book, status: 'PAUSED' }],
    ['em livro removido', () => claraLike(), { ...book, deletedAt: now }],
    [
      'em livro sem troca',
      () => claraLike(),
      { ...book, shareTypes: ['LOAN'] },
    ],
  ] as const)(
    'não dá match com curtida %s, sem alterar nenhuma das duas',
    (_case, reciprocalFactory, reciprocalBook) => {
      const reciprocal = reciprocalFactory();
      const before = reciprocal.snapshot;
      const mine = biaLike();

      expect(() =>
        mine.matchWith(reciprocal, reciprocalBook as TradeBook, 'clara', later),
      ).toThrow(expect.objectContaining({ code: 'TRADE_LIKE_NOT_FOUND' }));
      expect(mine.snapshot.status).toBe('PENDING');
      expect(reciprocal.snapshot).toEqual(before);
    },
  );

  it('é dispensada pelo dono do livro enquanto pendente', () => {
    const received = claraLike();

    received.dismiss(later);

    expect(received.snapshot).toMatchObject({
      status: 'DISMISSED',
      dismissedAt: later,
    });
  });

  it('não é dispensada de novo nem depois do match', () => {
    const matched = claraLike();
    biaLike().matchWith(matched, book, 'clara', later);

    expect(() => dismissed().dismiss(later)).toThrow(
      expect.objectContaining({ code: 'TRADE_LIKE_NOT_FOUND' }),
    );
    expect(() => matched.dismiss(later)).toThrow(
      expect.objectContaining({ code: 'TRADE_LIKE_NOT_FOUND' }),
    );
  });

  it('restaura o estado gravado', () => {
    const props = { ...claraLike().snapshot, status: 'MATCHED' as const };

    expect(TradeLike.restore(props).snapshot).toEqual(props);
  });
});

function dismissed() {
  const value = claraLike();
  value.dismiss(now);
  return value;
}
