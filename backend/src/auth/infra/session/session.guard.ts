import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { UnauthenticatedException } from '../../application/exceptions/unauthenticated.exception.js';
import { SessionCookies } from './session-cookies.js';
import {
  type SessionClaims,
  SessionTokenService,
} from './session-token.service.js';

export interface SessionRequest extends IncomingMessage {
  /** Preenchido pelo `SessionGuard` quando a sessão é válida. */
  sessionClaims?: SessionClaims;
}

/**
 * Exige uma sessão válida (RN-16). Confere só o JWT, sem consultar o banco, e
 * entrega as claims à rota em `request.sessionClaims`.
 *
 * Quando recusa uma requisição que trouxe o cookie, também o apaga (RN-17).
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly tokens: SessionTokenService,
    private readonly cookies: SessionCookies,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const request = http.getRequest<SessionRequest>();
    const token = this.cookies.read(request.headers.cookie);
    const claims = token ? await this.tokens.verify(token) : null;

    if (claims === null) {
      if (token !== undefined) {
        http
          .getResponse<ServerResponse>()
          .setHeader('Set-Cookie', this.cookies.clear());
      }

      throw new UnauthenticatedException();
    }

    request.sessionClaims = claims;
    return true;
  }
}
