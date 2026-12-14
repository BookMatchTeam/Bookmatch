import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Logger } from '@nestjs/common';

import { SessionTokenService } from '../../src/auth/infra/session/session-token.service.js';
import {
  createAuthTestApp,
  type AuthTestApp,
} from '../support/auth-test-app.js';

describe('Troca de nome (HTTP)', () => {
  let context: AuthTestApp;
  let cookie: string;
  const headers = {
    origin: 'http://localhost:5173',
    'x-bookmatch-client': 'web',
  };

  beforeEach(async () => {
    context = await createAuthTestApp();
    context.database.insertUser({
      id: 'ana',
      email: 'ana@example.com',
      status: 'ACTIVE',
    });
    cookie =
      'bookmatch_session=' +
      (await context.app.get(SessionTokenService).issue('ana'));
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await context.app.close();
  });

  it('normaliza o nome, devolve a sessão e registra só o id no log', async () => {
    const log = vi.spyOn(Logger.prototype, 'log');
    const response = await context.request({
      method: 'PUT',
      url: '/api/me/name',
      headers: { ...headers, cookie },
      payload: { name: '  Ana Lima  ' },
    });
    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.json()).toMatchObject({
      name: 'Ana Lima',
      profilePromptPending: true,
    });
    expect(log).toHaveBeenCalledWith({
      event: 'account_name_changed',
      userId: 'ana',
    });
  });
  it.each([{ name: ' A ' }, { name: 'a'.repeat(101) }, {}, { name: 1 }])(
    'valida o nome %j',
    async (payload) => {
      const response = await context.request({
        method: 'PUT',
        url: '/api/me/name',
        headers: { ...headers, cookie },
        payload,
      });
      expect(response.statusCode).toBe(422);
      expect(response.json().code).toBe(
        typeof payload.name === 'string' ? 'INVALID_NAME' : 'VALIDATION_ERROR',
      );
    },
  );

  it('exige sessão e proteção CSRF', async () => {
    expect(
      (
        await context.request({
          method: 'PUT',
          url: '/api/me/name',
          headers,
          payload: { name: 'Ana Lima' },
        })
      ).statusCode,
    ).toBe(401);
    expect(
      (
        await context.request({
          method: 'PUT',
          url: '/api/me/name',
          headers: { cookie, origin: headers.origin },
          payload: { name: 'Ana Lima' },
        })
      ).json().code,
    ).toBe('CSRF_CHECK_FAILED');
  });
});
