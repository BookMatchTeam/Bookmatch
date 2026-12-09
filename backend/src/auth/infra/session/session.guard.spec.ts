import type { ExecutionContext } from '@nestjs/common';
import { FixedClock } from '../../../shared/testing/fixed-clock.js';
import { UnauthenticatedException } from '../../application/exceptions/unauthenticated.exception.js';
import { SessionCookies } from './session-cookies.js';
import { SessionTokenService } from './session-token.service.js';
import { SessionGuard, type SessionRequest } from './session.guard.js';

const secret = 'segredo-de-teste-com-mais-de-32-caracteres';

function setup() {
  const clock = new FixedClock(new Date('2026-11-16T10:00:00.000Z'));
  const tokens = new SessionTokenService(secret, clock);
  const cookies = new SessionCookies(false);
  const guard = new SessionGuard(tokens, cookies);

  return { tokens, cookies, guard };
}

function httpContext(cookieHeader?: string) {
  const request = {
    headers: cookieHeader === undefined ? {} : { cookie: cookieHeader },
  } as SessionRequest;
  const headers = new Map<string, string>();
  const response = {
    setHeader: (name: string, value: string) => headers.set(name, value),
  };
  const context = {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ExecutionContext;

  return { context, request, headers };
}

describe('SessionGuard', () => {
  it('entrega as claims de um token válido à rota (RN-16)', async () => {
    const { tokens, guard } = setup();
    const token = await tokens.issue('user-1');
    const { context, request, headers } = httpContext(
      `outro=1; bookmatch_session=${token}`,
    );

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.sessionClaims?.sub).toBe('user-1');
    expect(headers.has('Set-Cookie')).toBe(false);
  });

  it('recusa a requisição sem cookie e não grava Set-Cookie (RN-16)', async () => {
    const { guard } = setup();
    const { context, headers } = httpContext();

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthenticatedException,
    );
    expect(headers.has('Set-Cookie')).toBe(false);
  });

  it('recusa um token inválido e apaga o cookie (RN-11, RN-17)', async () => {
    const { cookies, guard } = setup();
    const { context, headers } = httpContext('bookmatch_session=invalido');

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthenticatedException,
    );
    expect(headers.get('Set-Cookie')).toBe(cookies.clear());
  });

  it('apaga também um cookie vazio (RN-17)', async () => {
    const { cookies, guard } = setup();
    const { context, headers } = httpContext('bookmatch_session=');

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthenticatedException,
    );
    expect(headers.get('Set-Cookie')).toBe(cookies.clear());
  });
});
