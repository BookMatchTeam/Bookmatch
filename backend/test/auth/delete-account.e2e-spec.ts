import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Logger } from '@nestjs/common';

import { SessionTokenService } from '../../src/auth/infra/session/session-token.service.js';
import {
  createAuthTestApp,
  type AuthTestApp,
} from '../support/auth-test-app.js';
import { webClientHeaders } from '../support/test-app.js';

describe('Exclusão da conta (HTTP)', () => {
  let context: AuthTestApp;

  beforeEach(async () => {
    context = await createAuthTestApp();
    context.database.insertUser({
      id: 'ana',
      email: 'ana@example.com',
      status: 'ACTIVE',
    });
    context.database.insertUser({
      id: 'bia',
      email: 'bia@example.com',
      status: 'ACTIVE',
      passwordHash: null,
      googleSubject: 'google-bia',
    });
    context.database.books.push(
      { id: 'livro-ana', ownerId: 'ana' },
      { id: 'livro-bia', ownerId: 'bia' },
    );
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await context.app.close();
  });

  async function sessionCookie(userId: string) {
    const token = await context.app.get(SessionTokenService).issue(userId);
    return `bookmatch_session=${token}`;
  }

  function deleteAccount(headers: Record<string, string>) {
    return context.request({ method: 'DELETE', url: '/api/me', headers });
  }

  function setCookies(response: { headers: Record<string, unknown> }) {
    return ([] as string[]).concat(
      (response.headers['set-cookie'] as string | string[] | undefined) ?? [],
    );
  }

  it('exclui a conta, apaga os arquivos e os cookies (CA-01, CA-04)', async () => {
    const log = vi.spyOn(Logger.prototype, 'log');

    const response = await deleteAccount({
      ...webClientHeaders,
      cookie: await sessionCookie('ana'),
    });

    expect(response.statusCode).toBe(204);
    expect(response.body).toBe('');
    expect(response.headers['cache-control']).toBe('no-store');
    const cookies = setCookies(response);
    expect(cookies).toHaveLength(2);
    expect(cookies[0]).toMatch(/^bookmatch_session=;.*Max-Age=0/);
    expect(cookies[1]).toMatch(/^bookmatch_google_signup=;.*Max-Age=0/);
    expect(await context.database.findUserById('ana')).toBeNull();
    expect(context.database.books).toEqual([
      { id: 'livro-bia', ownerId: 'bia' },
    ]);
    expect(context.accountFiles.discarded).toEqual([
      { userId: 'ana', bookIds: ['livro-ana'] },
    ]);
    expect(log).toHaveBeenCalledWith({
      event: 'account_deleted',
      userId: 'ana',
    });
  });

  it('exclui uma conta criada pelo Google (CA-02)', async () => {
    const response = await deleteAccount({
      ...webClientHeaders,
      cookie: await sessionCookie('bia'),
    });

    expect(response.statusCode).toBe(204);
    expect(
      await context.database.findUserByGoogleSubject('google-bia'),
    ).toBeNull();
    expect(await context.database.findUserById('ana')).not.toBeNull();
  });

  it('responde 401 e apaga o cookie para uma conta já excluída (CA-06)', async () => {
    const cookie = await sessionCookie('ana');
    await deleteAccount({ ...webClientHeaders, cookie });

    const again = await deleteAccount({ ...webClientHeaders, cookie });

    expect(again.statusCode).toBe(401);
    expect(again.json().code).toBe('UNAUTHENTICATED');
    expect(setCookies(again)[0]).toMatch(/^bookmatch_session=;.*Max-Age=0/);
    expect(context.accountFiles.discarded).toHaveLength(1);
  });

  it('exige sessão e proteção CSRF, sem apagar nada (CA-07)', async () => {
    const withoutSession = await deleteAccount({ ...webClientHeaders });
    const withoutClient = await deleteAccount({
      origin: webClientHeaders.origin,
      cookie: await sessionCookie('ana'),
    });

    expect(withoutSession.statusCode).toBe(401);
    expect(withoutClient.statusCode).toBe(403);
    expect(withoutClient.json().code).toBe('CSRF_CHECK_FAILED');
    expect(await context.database.findUserById('ana')).not.toBeNull();
    expect(context.accountFiles.discarded).toEqual([]);
  });
});
