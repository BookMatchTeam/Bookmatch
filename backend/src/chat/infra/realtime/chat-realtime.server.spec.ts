import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { HttpAdapterHost } from '@nestjs/core';
import WebSocket from 'ws';
import { SessionCookies } from '../../../auth/infra/session/session-cookies.js';
import type { SessionTokenService } from '../../../auth/infra/session/session-token.service.js';
import type { AppConfig } from '../../../config/app-config.js';
import { RealtimeHub } from '../../../shared/infra/realtime/realtime-hub.js';
import {
  ChatRealtimeServer,
  SESSION_EXPIRED_CLOSE_CODE,
} from './chat-realtime.server.js';

const origin = 'http://localhost:5173';

describe('ChatRealtimeServer', () => {
  let http: Server;
  let realtime: ChatRealtimeServer;
  let hub: RealtimeHub;
  let expiresInMs: number;

  beforeEach(async () => {
    http = createServer();
    hub = new RealtimeHub();
    expiresInMs = 60_000;
    const tokens = {
      verify: async (token: string) =>
        token === 'valido'
          ? {
              sub: 'clara',
              iat: Math.floor(Date.now() / 1000),
              exp: (Date.now() + expiresInMs) / 1000,
            }
          : null,
    } as unknown as SessionTokenService;
    realtime = new ChatRealtimeServer(
      { httpAdapter: { getHttpServer: () => http } } as unknown as HttpAdapterHost,
      tokens,
      new SessionCookies(false),
      hub,
      { cors: { origins: [origin] } } as unknown as AppConfig,
    );
    realtime.onApplicationBootstrap();
    await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
  });

  afterEach(async () => {
    realtime.onApplicationShutdown();
    await new Promise((resolve) => http.close(resolve));
  });

  function open() {
    const { port } = http.address() as AddressInfo;
    return new WebSocket(`ws://127.0.0.1:${port}/api/realtime`, {
      headers: { origin, cookie: 'bookmatch_session=valido' },
    });
  }

  it('fecha a conexão com 4401 quando a sessão expira e a tira do hub', async () => {
    expiresInMs = 50;
    const ws = open();

    const code = await new Promise<number>((resolve) =>
      ws.on('close', (closeCode) => resolve(closeCode)),
    );

    expect(code).toBe(SESSION_EXPIRED_CLOSE_CODE);
    await vi.waitFor(() => expect(hub.connectionCount('clara')).toBe(0));
  });

  it('ignora mensagens do cliente e mantém a conexão', async () => {
    const ws = open();
    await new Promise((resolve) => ws.on('open', resolve));

    ws.send('qualquer coisa');
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(ws.readyState).toBe(WebSocket.OPEN);
    expect(hub.connectionCount('clara')).toBe(1);
    ws.terminate();
  });

  it('fecha as conexões quando a aplicação encerra', async () => {
    const ws = open();
    await new Promise((resolve) => ws.on('open', resolve));
    const closed = new Promise<number>((resolve) =>
      ws.on('close', (code) => resolve(code)),
    );

    realtime.onApplicationShutdown();

    expect(await closed).toBe(1001);
  });
});
