import {
  createTestApp,
  webClientHeaders,
  type TestApp,
} from '../support/test-app.js';
import { SessionTokenService } from '../../src/auth/infra/session/session-token.service.js';
import { TRADES_GATEWAY } from '../../src/trades/infra/trades.tokens.js';
import { TradeLike } from '../../src/trades/application/entities/trade-like.entity.js';

const bookId = '0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90';
const likeId = '0193d0f1-2a3b-7c4d-8e5f-6a7b8c9d0e1f';
const book = {
  id: bookId,
  ownerId: 'bia',
  status: 'AVAILABLE',
  deletedAt: null,
  shareTypes: ['TRADE'],
};

describe('Rotas de troca (e2e)', () => {
  let app: TestApp;
  let cookie: string;
  const trades = {
    findBook: vi.fn(),
    hasLiked: vi.fn(),
    saveLike: vi.fn(),
    listReceived: vi.fn(),
    getShelf: vi.fn(),
    findReceivedLike: vi.fn(),
    saveDismissal: vi.fn(),
  };
  beforeEach(async () => {
    vi.resetAllMocks();
    app = await createTestApp({
      overrides: [{ provide: TRADES_GATEWAY, useValue: trades }],
    });
    cookie = `bookmatch_session=${await app.app.get(SessionTokenService).issue('clara')}`;
  });
  afterEach(async () => {
    await app.app.close();
  });

  it.each([
    ['GET', '/api/me/trade-likes/received'],
    ['GET', `/api/me/trade-likes/${likeId}/shelf`],
    ['POST', '/api/trade-likes'],
    ['POST', `/api/trade-likes/${likeId}/dismiss`],
  ] as const)('exige sessão em %s %s', async (method, url) => {
    const res = await app.request({ method, url, headers: webClientHeaders });
    expect(res.statusCode).toBe(401);
    expect(res.json().code).toBe('UNAUTHENTICATED');
  });

  it('curte com cookie e CSRF, sem cache, e responde o match', async () => {
    trades.findBook.mockResolvedValue(book);
    trades.hasLiked.mockResolvedValue(false);
    trades.saveLike.mockResolvedValue(null);
    const res = await app.request({
      method: 'POST',
      url: '/api/trade-likes',
      headers: { cookie, ...webClientHeaders },
      payload: { bookId, replyToLikeId: likeId },
    });
    expect(res.statusCode).toBe(201);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.json()).toMatchObject({ bookId, match: null });
    expect(trades.saveLike.mock.calls[0][0]).toMatchObject({
      replyToLikeId: likeId,
    });
  });

  it.each([{}, { bookId: 'invalid' }, { bookId, replyToLikeId: 'invalid' }])(
    'valida o corpo da curtida: %o',
    async (payload) => {
      const res = await app.request({
        method: 'POST',
        url: '/api/trade-likes',
        headers: { cookie, ...webClientHeaders },
        payload,
      });
      expect(res.statusCode).toBe(422);
      expect(res.json().code).toBe('VALIDATION_ERROR');
    },
  );

  it.each([
    [{ ...book, ownerId: 'clara' }, 422, 'CANNOT_LIKE_OWN_BOOK'],
    [{ ...book, shareTypes: ['LOAN'] }, 422, 'BOOK_NOT_FOR_TRADE'],
    [{ ...book, status: 'PAUSED' }, 404, 'BOOK_NOT_AVAILABLE'],
    [null, 404, 'BOOK_NOT_AVAILABLE'],
  ])('traduz a regra do livro %#', async (found, status, code) => {
    trades.findBook.mockResolvedValue(found);
    trades.hasLiked.mockResolvedValue(false);
    const res = await app.request({
      method: 'POST',
      url: '/api/trade-likes',
      headers: { cookie, ...webClientHeaders },
      payload: { bookId },
    });
    expect(res.statusCode).toBe(status);
    expect(res.json().code).toBe(code);
  });

  it('responde 409 para curtida repetida', async () => {
    trades.findBook.mockResolvedValue(book);
    trades.hasLiked.mockResolvedValue(true);
    const res = await app.request({
      method: 'POST',
      url: '/api/trade-likes',
      headers: { cookie, ...webClientHeaders },
      payload: { bookId },
    });
    expect(res.statusCode).toBe(409);
    expect(res.json().code).toBe('TRADE_ALREADY_LIKED');
  });

  it.each(['/api/trade-likes', `/api/trade-likes/${likeId}/dismiss`])(
    'exige proteção CSRF e Origin em %s',
    async (url) => {
      for (const headers of [
        { cookie },
        { cookie, 'x-bookmatch-client': 'web' },
      ]) {
        const res = await app.request({
          method: 'POST',
          url,
          headers,
          payload: { bookId },
        });
        expect(res.statusCode).toBe(403);
        expect(res.json().code).toBe('CSRF_CHECK_FAILED');
      }
    },
  );

  it.each([
    ['GET', '/api/me/trade-likes/invalid/shelf'],
    ['POST', '/api/trade-likes/invalid/dismiss'],
  ] as const)('valida UUID em %s %s', async (method, url) => {
    const res = await app.request({
      method,
      url,
      headers: { cookie, ...webClientHeaders },
    });
    expect(res.statusCode).toBe(422);
    expect(res.json().code).toBe('VALIDATION_ERROR');
  });

  it('lista as curtidas recebidas da sessão', async () => {
    trades.listReceived.mockResolvedValue([]);
    const res = await app.request({
      method: 'GET',
      url: '/api/me/trade-likes/received',
      headers: { cookie },
    });
    expect(res.statusCode).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.json()).toEqual({ items: [] });
    expect(trades.listReceived).toHaveBeenCalledWith('clara');
  });

  it('responde 404 para estante de curtida indisponível', async () => {
    trades.getShelf.mockResolvedValue(null);
    const res = await app.request({
      method: 'GET',
      url: `/api/me/trade-likes/${likeId}/shelf`,
      headers: { cookie },
    });
    expect(res.statusCode).toBe(404);
    expect(res.json().code).toBe('TRADE_LIKE_NOT_FOUND');
  });

  it('dispensa a curtida com 204', async () => {
    trades.findReceivedLike.mockResolvedValue(
      TradeLike.restore({
        id: likeId,
        bookId,
        likerId: 'rafael',
        status: 'PENDING',
        matchedAt: null,
        dismissedAt: null,
        createdAt: new Date(),
      }),
    );
    trades.saveDismissal.mockResolvedValue(true);
    const res = await app.request({
      method: 'POST',
      url: `/api/trade-likes/${likeId}/dismiss`,
      headers: { cookie, ...webClientHeaders },
    });
    expect(res.statusCode).toBe(204);
    expect(trades.findReceivedLike).toHaveBeenCalledWith(likeId, 'clara');
  });
});
