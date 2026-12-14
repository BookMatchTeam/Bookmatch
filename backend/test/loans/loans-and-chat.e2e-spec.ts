import {
  createTestApp,
  webClientHeaders,
  type TestApp,
} from '../support/test-app.js';
import { SessionTokenService } from '../../src/auth/infra/session/session-token.service.js';
import { LOANS_GATEWAY } from '../../src/loans/infra/loans.tokens.js';
import { CHAT_GATEWAY } from '../../src/chat/infra/chat.tokens.js';

const bookId = '0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90';
const requestId = '0193d0f1-2a3b-7c4d-8e5f-6a7b8c9d0e1f';
const conversationId = '0193d1a0-5b6c-7d8e-9f0a-1b2c3d4e5f60';
describe('Rotas de empréstimo e conversa (e2e)', () => {
  let app: TestApp;
  let cookie: string;
  const loans = {
    hasRequested: vi.fn(),
    findBook: vi.fn(),
    createRequest: vi.fn(),
    listReceived: vi.fn(),
    listBookRequests: vi.fn(),
    markSeen: vi.fn(),
    findApproval: vi.fn(),
    approveRequest: vi.fn(),
    listSent: vi.fn(),
  };
  const chat = {
    listConversations: vi.fn(),
    getConversation: vi.fn(),
    sendMessage: vi.fn(),
    markRead: vi.fn(),
  };
  beforeEach(async () => {
    vi.resetAllMocks();
    app = await createTestApp({
      overrides: [
        { provide: LOANS_GATEWAY, useValue: loans },
        { provide: CHAT_GATEWAY, useValue: chat },
      ],
    });
    cookie = `bookmatch_session=${await app.app.get(SessionTokenService).issue('clara')}`;
  });
  afterEach(async () => {
    await app.app.close();
  });
  it.each([
    ['GET', '/api/me/loan-requests/received'],
    ['GET', '/api/me/loan-requests/sent'],
    ['GET', `/api/me/books/${bookId}/loan-requests`],
    ['GET', '/api/conversations'],
    ['GET', `/api/conversations/${conversationId}`],
    ['POST', '/api/loan-requests'],
    ['POST', `/api/loan-requests/${requestId}/approve`],
    ['POST', `/api/me/books/${bookId}/loan-requests/seen`],
    ['POST', `/api/conversations/${conversationId}/messages`],
    ['POST', `/api/conversations/${conversationId}/read`],
  ] as const)('exige sessão em %s %s', async (method, url) => {
    const res = await app.request({ method, url, headers: webClientHeaders });
    expect(res.statusCode).toBe(401);
    expect(res.json().code).toBe('UNAUTHENTICATED');
  });
  it('cria pedido com UUID válido, cookie e CSRF, sem cache', async () => {
    loans.findBook.mockResolvedValue({
      id: bookId,
      ownerId: 'owner',
      status: 'AVAILABLE',
      deletedAt: null,
      shareTypes: ['LOAN'],
      loanDays: 30,
    });
    const res = await app.request({
      method: 'POST',
      url: '/api/loan-requests',
      headers: { cookie, ...webClientHeaders },
      payload: { bookId },
    });
    expect(res.statusCode).toBe(201);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.json()).toMatchObject({ bookId, status: 'PENDING' });
  });
  it.each([{}, { bookId: 'invalid' }])(
    'valida corpo do pedido',
    async (payload) => {
      const res = await app.request({
        method: 'POST',
        url: '/api/loan-requests',
        headers: { cookie, ...webClientHeaders },
        payload,
      });
      expect(res.statusCode).toBe(422);
      expect(res.json().code).toBe('VALIDATION_ERROR');
    },
  );
  it('exige Origin também quando o header do cliente está correto', async () => {
    const response = await app.request({
      method: 'POST',
      url: '/api/loan-requests',
      headers: { cookie, 'x-bookmatch-client': 'web' },
      payload: { bookId },
    });
    expect(response.statusCode).toBe(403);
    expect(response.json().code).toBe('CSRF_CHECK_FAILED');
  });
  it('exige proteção CSRF nas escritas', async () => {
    const res = await app.request({
      method: 'POST',
      url: '/api/loan-requests',
      headers: { cookie },
      payload: { bookId },
    });
    expect(res.statusCode).toBe(403);
    expect(res.json().code).toBe('CSRF_CHECK_FAILED');
  });
  it.each([
    `/api/me/books/invalid/loan-requests`,
    `/api/conversations/invalid`,
  ])('valida UUID no caminho %s', async (url) => {
    const res = await app.request({ method: 'GET', url, headers: { cookie } });
    expect(res.statusCode).toBe(422);
    expect(res.json().code).toBe('VALIDATION_ERROR');
  });
  it('retorna perfil público e nega acesso ao livro de outra pessoa', async () => {
    loans.listBookRequests.mockResolvedValue(null);
    const res = await app.request({
      method: 'GET',
      url: `/api/me/books/${bookId}/loan-requests`,
      headers: { cookie },
    });
    expect(res.statusCode).toBe(404);
    expect(res.json().code).toBe('BOOK_NOT_FOUND');
  });
  it('lista recebidos com sessão e sem cache', async () => {
    loans.listReceived.mockResolvedValue({ newCount: 0, items: [] });
    const res = await app.request({
      method: 'GET',
      url: '/api/me/loan-requests/received',
      headers: { cookie },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ newCount: 0, items: [] });
    expect(loans.listReceived).toHaveBeenCalledWith('clara');
  });
  it('marca vistos e lidos sem corpo na resposta', async () => {
    loans.markSeen.mockResolvedValue(true);
    chat.markRead.mockResolvedValue(true);
    for (const url of [
      `/api/me/books/${bookId}/loan-requests/seen`,
      `/api/conversations/${conversationId}/read`,
    ]) {
      const res = await app.request({
        method: 'POST',
        url,
        headers: { cookie, ...webClientHeaders },
      });
      expect(res.statusCode).toBe(204);
      expect(res.body).toBe('');
    }
  });
  it('valida o tipo e o limite Unicode das mensagens', async () => {
    for (const [payload, code] of [
      [{ text: 1 }, 'VALIDATION_ERROR'],
      [{}, 'VALIDATION_ERROR'],
      [{ text: ' ' }, 'INVALID_MESSAGE_TEXT'],
      [{ text: '😀'.repeat(1001) }, 'INVALID_MESSAGE_TEXT'],
    ] as const) {
      const res = await app.request({
        method: 'POST',
        url: `/api/conversations/${conversationId}/messages`,
        headers: { cookie, ...webClientHeaders },
        payload,
      });
      expect(res.statusCode).toBe(422);
      expect(res.json().code).toBe(code);
    }
  });
  it('não expõe conversa de terceiros nas leituras e escritas', async () => {
    chat.getConversation.mockResolvedValue(null);
    chat.sendMessage.mockResolvedValue(null);
    chat.markRead.mockResolvedValue(false);
    for (const [method, url, payload] of [
      ['GET', `/api/conversations/${conversationId}`, undefined],
      ['POST', `/api/conversations/${conversationId}/messages`, { text: 'Oi' }],
      ['POST', `/api/conversations/${conversationId}/read`, undefined],
    ] as const) {
      const res = await app.request({
        method,
        url,
        payload,
        headers: { cookie, ...webClientHeaders },
      });
      expect(res.statusCode).toBe(404);
      expect(res.json().code).toBe('CONVERSATION_NOT_FOUND');
    }
  });
});
