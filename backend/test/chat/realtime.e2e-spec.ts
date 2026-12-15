import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import WebSocket from 'ws';
import {
  createTestApp,
  webClientHeaders,
  type TestApp,
} from '../support/test-app.js';
import { SessionTokenService } from '../../src/auth/infra/session/session-token.service.js';
import { CHAT_GATEWAY } from '../../src/chat/infra/chat.tokens.js';
import { LOANS_GATEWAY } from '../../src/loans/infra/loans.tokens.js';
import { LoanRequest } from '../../src/loans/application/entities/loan-request.entity.js';
import { RealtimeHub } from '../../src/shared/infra/realtime/realtime-hub.js';

const conversationId = '0193d1a0-5b6c-7d8e-9f0a-1b2c3d4e5f60';
const requestId = '0193d0f1-2a3b-7c4d-8e5f-6a7b8c9d0e1f';
const origin = webClientHeaders.origin;

describe('WebSocket de mensagens (e2e)', () => {
  let app: TestApp;
  let url: string;
  const sockets: WebSocket[] = [];
  const chat = {
    listConversations: vi.fn(),
    getConversation: vi.fn(),
    sendMessage: vi.fn(),
    markRead: vi.fn(),
  };
  const loans = {
    requestWithLockedBook: vi.fn(),
    approveWithLockedBook: vi.fn(),
    listReceived: vi.fn(),
    listBookRequests: vi.fn(),
    markSeen: vi.fn(),
    listSent: vi.fn(),
  };

  async function cookieFor(userId: string) {
    const token = await app.app.get(SessionTokenService).issue(userId);
    return `bookmatch_session=${token}`;
  }

  /** Abre o WebSocket e devolve a conexão aberta ou o status recusado. */
  function connect(headers: Record<string, string>, path = '/api/realtime') {
    const ws = new WebSocket(`${url}${path}`, { headers });
    sockets.push(ws);
    const events: unknown[] = [];
    ws.on('message', (data) => events.push(JSON.parse(String(data))));
    const result = new Promise<{ status: number }>((resolve) => {
      ws.on('open', () => resolve({ status: 101 }));
      ws.on('unexpected-response', (_req, res) =>
        resolve({ status: res.statusCode ?? 0 }),
      );
      ws.on('error', () => resolve({ status: 0 }));
    });
    return { ws, events, result };
  }

  async function waitFor<T>(read: () => T | undefined, timeoutMs = 2000) {
    const started = Date.now();
    for (;;) {
      const value = read();
      if (value !== undefined) return value;
      if (Date.now() - started > timeoutMs) throw new Error('timeout');
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }

  beforeEach(async () => {
    vi.resetAllMocks();
    app = await createTestApp({
      overrides: [
        { provide: CHAT_GATEWAY, useValue: chat },
        { provide: LOANS_GATEWAY, useValue: loans },
      ],
    });
    await app.app.listen(0, '127.0.0.1');
    const { port } = (app.app.getHttpServer() as Server).address() as AddressInfo;
    url = `ws://127.0.0.1:${port}`;
  });

  afterEach(async () => {
    for (const ws of sockets.splice(0)) ws.terminate();
    await app.app.close();
  });

  it('aceita a conexão com sessão válida e Origin permitida', async () => {
    const { result } = connect({ origin, cookie: await cookieFor('clara') });

    expect(await result).toEqual({ status: 101 });
    await waitFor(() =>
      app.app.get(RealtimeHub).connectionCount('clara') === 1 ? true : undefined,
    );
  });

  it('recusa sem sessão ou com sessão inválida (401)', async () => {
    expect(await connect({ origin }).result).toEqual({ status: 401 });
    expect(
      await connect({ origin, cookie: 'bookmatch_session=invalido' }).result,
    ).toEqual({ status: 401 });
  });

  it('recusa sem Origin ou com Origin fora da lista (403)', async () => {
    const cookie = await cookieFor('clara');

    expect(await connect({ cookie }).result).toEqual({ status: 403 });
    expect(
      await connect({ cookie, origin: 'https://evil.example' }).result,
    ).toEqual({ status: 403 });
  });

  it('recusa outro caminho (404)', async () => {
    expect(
      await connect({ origin, cookie: await cookieFor('clara') }, '/api/outro')
        .result,
    ).toEqual({ status: 404 });
  });

  it('entrega a mensagem enviada aos dois participantes, com o fromMe de cada um', async () => {
    const clara = connect({ origin, cookie: await cookieFor('clara') });
    const bia = connect({ origin, cookie: await cookieFor('bia') });
    const joao = connect({ origin, cookie: await cookieFor('joao') });
    await Promise.all([clara.result, bia.result, joao.result]);
    chat.sendMessage.mockImplementation(async (input) => ({
      message: {
        id: input.id,
        text: input.text,
        sentAt: input.now,
        senderId: input.userId,
      },
      participantIds: ['clara', 'bia'],
    }));

    const res = await app.request({
      method: 'POST',
      url: `/api/conversations/${conversationId}/messages`,
      headers: { cookie: await cookieFor('clara'), ...webClientHeaders },
      payload: { text: 'Oi, Bia!' },
    });
    expect(res.statusCode).toBe(201);

    const event = (fromMe: boolean) => ({
      type: 'message.created',
      conversationId,
      message: {
        id: res.json().id,
        kind: 'TEXT',
        text: 'Oi, Bia!',
        sentAt: res.json().sentAt,
        fromMe,
      },
    });
    expect(await waitFor(() => bia.events[0])).toEqual(event(false));
    expect(await waitFor(() => clara.events[0])).toEqual(event(true));
    expect(joao.events).toEqual([]);
  });

  it('avisa os dois participantes quando a aprovação abre a conversa', async () => {
    const owner = connect({ origin, cookie: await cookieFor('owner') });
    const clara = connect({ origin, cookie: await cookieFor('clara') });
    await Promise.all([owner.result, clara.result]);
    const book = {
      id: 'book',
      ownerId: 'owner',
      status: 'AVAILABLE' as const,
      deletedAt: null,
      shareTypes: ['LOAN' as const],
      loanDays: 30,
    };
    loans.approveWithLockedBook.mockImplementation(async (_input, decide) => {
      decide({
        request: LoanRequest.request({
          id: requestId,
          requesterId: 'clara',
          book,
          now: new Date(),
        }),
        book,
      });
    });

    const res = await app.request({
      method: 'POST',
      url: `/api/loan-requests/${requestId}/approve`,
      headers: { cookie: await cookieFor('owner'), ...webClientHeaders },
    });
    expect(res.statusCode).toBe(200);

    const event = {
      type: 'conversation.created',
      conversationId: res.json().conversationId,
    };
    expect(await waitFor(() => clara.events[0])).toEqual(event);
    expect(await waitFor(() => owner.events[0])).toEqual(event);
  });

  it('remove a conexão do hub quando o cliente fecha', async () => {
    const clara = connect({ origin, cookie: await cookieFor('clara') });
    await clara.result;
    const hub = app.app.get(RealtimeHub);
    await waitFor(() => (hub.connectionCount('clara') === 1 ? true : undefined));

    clara.ws.close();

    await waitFor(() => (hub.connectionCount('clara') === 0 ? true : undefined));
  });
});
