import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  createProfilesTestApp,
  type ProfilesTestApp,
} from '../support/profiles-test-app.js';

describe('Sobre mim, gêneros e convite (HTTP)', () => {
  let context: ProfilesTestApp;
  let cookie: string;
  const headers = {
    origin: 'http://localhost:5173',
    'x-bookmatch-client': 'web',
  };

  beforeEach(async () => {
    context = await createProfilesTestApp();
    context.database.insertUser('ana');
    context.database.genres.push(
      { id: 'poesia', name: 'Poesia' },
      { id: 'classicos', name: 'Clássicos' },
    );
    cookie = await context.sessionCookie('ana');
  });

  afterEach(async () => {
    await context.app.close();
  });

  it('consulta catálogo ordenado e perfil vazio sem cache', async () => {
    const genres = await context.request({
      method: 'GET',
      url: '/api/genres',
      headers: { cookie },
    });
    expect(genres.statusCode).toBe(200);
    expect(genres.json().map((g: { id: string }) => g.id)).toEqual([
      'classicos',
      'poesia',
    ]);
    const profile = await context.request({
      method: 'GET',
      url: '/api/me/profile',
      headers: { cookie },
    });
    expect(profile.statusCode).toBe(200);
    expect(profile.headers['cache-control']).toBe('no-store');
    expect(profile.json()).toEqual({ bio: null, genres: [] });
  });

  it('substitui, normaliza e permite limpar o perfil', async () => {
    const response = await context.request({
      method: 'PUT',
      url: '/api/me/profile',
      headers: { ...headers, cookie },
      payload: { bio: '  Leio\nsempre  ', genreIds: ['poesia', 'classicos'] },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      bio: 'Leio\nsempre',
      genres: [
        { id: 'classicos', name: 'Clássicos' },
        { id: 'poesia', name: 'Poesia' },
      ],
    });
    const clear = await context.request({
      method: 'PUT',
      url: '/api/me/profile',
      headers: { ...headers, cookie },
      payload: { bio: '   ', genreIds: [] },
    });
    expect(clear.json()).toEqual({ bio: null, genres: [] });
  });
  it.each([
    { genreIds: [] },
    { bio: 42, genreIds: [] },
    { bio: null },
    { bio: 'a'.repeat(301), genreIds: [] },
    { bio: null, genreIds: ['poesia', 'poesia'] },
    { bio: null, genreIds: ['a', 'b', 'c', 'd', 'e', 'f'] },
  ])('recusa entrada inválida sem gravar: %j', async (payload) => {
    const response = await context.request({
      method: 'PUT',
      url: '/api/me/profile',
      headers: { ...headers, cookie },
      payload,
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().code).toBe('VALIDATION_ERROR');
    expect(await context.database.findProfile('ana')).toEqual({
      bio: null,
      genres: [],
    });
  });

  it('aceita 300 caracteres Unicode depois de tirar espaços das pontas', async () => {
    const bio = '📚'.repeat(300);
    const response = await context.request({
      method: 'PUT',
      url: '/api/me/profile',
      headers: { ...headers, cookie },
      payload: { bio: `  ${bio}  `, genreIds: [] },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().bio).toBe(bio);
  });

  it('recusa 301 caracteres Unicode sem alterar o perfil', async () => {
    const response = await context.request({
      method: 'PUT',
      url: '/api/me/profile',
      headers: { ...headers, cookie },
      payload: { bio: '📚'.repeat(301), genreIds: [] },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().code).toBe('VALIDATION_ERROR');
    expect(await context.database.findProfile('ana')).toEqual({
      bio: null,
      genres: [],
    });
  });

  it('gênero inexistente mantém o perfil anterior', async () => {
    await context.database.replaceProfile('ana', 'antes', ['poesia']);
    const response = await context.request({
      method: 'PUT',
      url: '/api/me/profile',
      headers: { ...headers, cookie },
      payload: { bio: 'depois', genreIds: ['inexistente'] },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().code).toBe('GENRE_NOT_FOUND');
    expect((await context.database.findProfile('ana'))?.bio).toBe('antes');
  });
  it.each([
    ['GET', '/api/genres'],
    ['GET', '/api/me/profile'],
    ['PUT', '/api/me/profile'],
    ['POST', '/api/me/profile-prompt/seen'],
  ] as const)('exige sessão em %s %s', async (method, url) => {
    const response = await context.request({ method, url, headers });
    expect(response.statusCode).toBe(401);
    expect(response.json().code).toBe('UNAUTHENTICATED');
  });
  it.each([
    ['PUT', '/api/me/profile'],
    ['POST', '/api/me/profile-prompt/seen'],
  ] as const)('exige CSRF em %s %s', async (method, url) => {
    for (const invalid of [
      { cookie, origin: headers.origin },
      { cookie, ...headers, origin: 'https://invasor.example' },
    ]) {
      const response = await context.request({ method, url, headers: invalid });
      expect(response.statusCode).toBe(403);
      expect(response.json().code).toBe('CSRF_CHECK_FAILED');
    }
  });
  it.each([
    ['GET', '/api/me/profile'],
    ['PUT', '/api/me/profile'],
    ['POST', '/api/me/profile-prompt/seen'],
  ] as const)('recusa conta removida em %s %s', async (method, url) => {
    const missing = await context.sessionCookie('removida');
    const response = await context.request({
      method,
      url,
      headers: { ...headers, cookie: missing },
      ...(method === 'PUT' ? { payload: { bio: null, genreIds: [] } } : {}),
    });
    expect(response.statusCode).toBe(401);
  });

  it('avisa duas vezes sem alterar a primeira data', async () => {
    for (let i = 0; i < 2; i++) {
      const result = await context.request({
        method: 'POST',
        url: '/api/me/profile-prompt/seen',
        headers: { ...headers, cookie },
      });
      expect(result.statusCode).toBe(204);
    }
    expect(context.database.promptSeenAt.size).toBe(1);
  });
});
