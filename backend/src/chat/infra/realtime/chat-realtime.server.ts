import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { WebSocketServer, type WebSocket } from 'ws';
import { SessionCookies } from '../../../auth/infra/session/session-cookies.js';
import {
  type SessionClaims,
  SessionTokenService,
} from '../../../auth/infra/session/session-token.service.js';
import { APP_CONFIG, type AppConfig } from '../../../config/app-config.js';
import { RealtimeHub } from '../../../shared/infra/realtime/realtime-hub.js';

/** Endereço do WebSocket, relativo à raiz da API (ADR-014). */
export const REALTIME_PATH = '/api/realtime';
/** Intervalo do ping; uma conexão sem pong até o ping seguinte é encerrada. */
export const REALTIME_HEARTBEAT_MS = 30_000;
/** Código de fechamento quando a sessão expira. */
export const SESSION_EXPIRED_CLOSE_CODE = 4401;
const MAX_TIMER_MS = 2_147_483_647;

function reject(socket: Duplex, status: number, reason: string): void {
  socket.end(
    `HTTP/1.1 ${status} ${reason}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`,
  );
}

/**
 * Aceita os WebSockets de `REALTIME_PATH` no mesmo servidor HTTP da API e
 * registra cada conexão no `RealtimeHub` com o usuário da sessão.
 *
 * O upgrade só acontece com `Origin` da lista do CORS (403 sem ela, contra
 * cross-site WebSocket hijacking) e com o cookie de sessão válido (401). O
 * canal só envia avisos do servidor: mensagens do cliente são ignoradas.
 */
@Injectable()
export class ChatRealtimeServer
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(ChatRealtimeServer.name);
  private readonly wss = new WebSocketServer({
    noServer: true,
    maxPayload: 1024,
  });
  private readonly alive = new WeakSet<WebSocket>();
  private readonly allowedOrigins: ReadonlySet<string>;
  private heartbeat: NodeJS.Timeout | undefined;
  private server: Server | undefined;

  constructor(
    @Inject(HttpAdapterHost) private readonly adapterHost: HttpAdapterHost,
    @Inject(SessionTokenService) private readonly tokens: SessionTokenService,
    @Inject(SessionCookies) private readonly cookies: SessionCookies,
    @Inject(RealtimeHub) private readonly hub: RealtimeHub,
    @Inject(APP_CONFIG) config: AppConfig,
  ) {
    this.allowedOrigins = new Set(config.cors.origins);
  }

  onApplicationBootstrap(): void {
    this.server = this.adapterHost.httpAdapter.getHttpServer() as Server;
    this.server.on('upgrade', this.onUpgrade);
    this.heartbeat = setInterval(() => this.beat(), REALTIME_HEARTBEAT_MS);
    this.heartbeat.unref();
  }

  onApplicationShutdown(): void {
    clearInterval(this.heartbeat);
    this.server?.off('upgrade', this.onUpgrade);
    for (const client of this.wss.clients) client.close(1001, 'Servidor encerrando');
    this.wss.close();
  }

  private readonly onUpgrade = (
    request: IncomingMessage,
    socket: Duplex,
    head: Buffer,
  ): void => {
    socket.on('error', () => socket.destroy());
    this.accept(request, socket, head).catch((error: unknown) => {
      this.logger.error('Falha ao aceitar o WebSocket', error);
      reject(socket, 500, 'Internal Server Error');
    });
  };

  private async accept(
    request: IncomingMessage,
    socket: Duplex,
    head: Buffer,
  ): Promise<void> {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname;
    if (path !== REALTIME_PATH) return reject(socket, 404, 'Not Found');

    const origin = request.headers.origin;
    if (typeof origin !== 'string' || !this.allowedOrigins.has(origin))
      return reject(socket, 403, 'Forbidden');

    const token = this.cookies.read(request.headers.cookie);
    const claims = token ? await this.tokens.verify(token) : null;
    if (!claims) return reject(socket, 401, 'Unauthorized');

    this.wss.handleUpgrade(request, socket, head, (ws) =>
      this.register(ws, claims),
    );
  }

  private register(ws: WebSocket, claims: SessionClaims): void {
    const remove = this.hub.add(claims.sub, ws);
    this.alive.add(ws);
    const untilExpiry = Math.min(
      Math.max(0, claims.exp * 1000 - Date.now()),
      MAX_TIMER_MS,
    );
    const expiry = setTimeout(
      () => ws.close(SESSION_EXPIRED_CLOSE_CODE, 'Sessão expirada'),
      untilExpiry,
    );
    expiry.unref();
    ws.on('pong', () => this.alive.add(ws));
    ws.on('error', () => ws.terminate());
    ws.on('close', () => {
      remove();
      clearTimeout(expiry);
    });
  }

  private beat(): void {
    for (const ws of this.wss.clients) {
      if (!this.alive.has(ws)) {
        ws.terminate();
        continue;
      }
      this.alive.delete(ws);
      ws.ping();
    }
  }
}
