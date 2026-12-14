import { hash } from 'argon2';
import { decodeJwt, decodeProtectedHeader, SignJWT } from 'jose';
import {
  createAuthTestApp,
  type AuthTestApp,
} from '../support/auth-test-app.js';
import { testConfig, webClientHeaders } from '../support/test-app.js';

describe('autenticação por sessão (e2e)', () => {
  let testApp: AuthTestApp;
  beforeEach(async () => {
    testApp = await createAuthTestApp();
    testApp.database.insertUser({
      id: 'user-1',
      email: 'ana@exemplo.com',
      status: 'ACTIVE',
      passwordHash: await hash('Senha@1234'),
    });
  });
  afterEach(async () => {
    await testApp.app.close();
  });
  const cookie = (response: { headers: Record<string, unknown> }) =>
    String(response.headers['set-cookie']);
  const token = (response: { headers: Record<string, unknown> }) =>
    cookie(response).split(';')[0].split('=')[1];
  const signIn = (email = 'ana@exemplo.com', password = 'Senha@1234') =>
    testApp.request({
      method: 'POST',
      url: '/api/auth/sign-in',
      headers: webClientHeaders,
      payload: { email, password },
    });
  const session = (value?: string) =>
    testApp.request({
      method: 'GET',
      url: '/api/auth/session',
      headers: value ? { cookie: `bookmatch_session=${value}` } : {},
    });

  it('entra com e-mail normalizado, cookie e perfil', async () => {
    const response = await signIn('  ANA@EXEMPLO.COM ');
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      id: 'user-1',
      name: 'Ana Souza',
      email: 'ana@exemplo.com',
      city: { id: 3550308, name: 'São Paulo', uf: 'SP' },
      photoUrl: null,
      profilePromptPending: true,
    });
    expect(response.headers['cache-control']).toBe('no-store');
    expect(cookie(response)).toContain('HttpOnly');
    expect(cookie(response)).toContain('SameSite=Lax');
    expect(cookie(response)).toContain('Max-Age=604800');
    expect(decodeProtectedHeader(token(response)).alg).toBe('HS256');
    expect(Object.keys(decodeJwt(token(response))).sort()).toEqual([
      'exp',
      'iat',
      'sub',
    ]);
  });
  it('não revela conta nem status com senha errada', async () => {
    const wrong = await signIn('ana@exemplo.com', 'errada');
    const missing = await signIn('sem@exemplo.com', 'errada');
    expect(wrong.statusCode).toBe(401);
    expect(missing.json()).toEqual(wrong.json());
    expect(wrong.json().code).toBe('INVALID_CREDENTIALS');
    expect(wrong.headers['set-cookie']).toBeUndefined();
    testApp.database.users[0].status = 'PENDING_VERIFICATION';
    expect((await signIn()).json().code).toBe('EMAIL_NOT_VERIFIED');
    expect((await signIn('ana@exemplo.com', 'errada')).json().code).toBe(
      'INVALID_CREDENTIALS',
    );
  });
  it('não bloqueia após dez erros e substitui a sessão ao entrar novamente', async () => {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      expect((await signIn('ana@exemplo.com', 'errada')).statusCode).toBe(401);
    }
    const first = await signIn();
    expect(first.statusCode).toBe(200);
    testApp.clock.advance({ seconds: 1 });
    const second = await testApp.request({
      method: 'POST',
      url: '/api/auth/sign-in',
      headers: {
        ...webClientHeaders,
        cookie: `bookmatch_session=${token(first)}`,
      },
      payload: { email: 'ana@exemplo.com', password: 'Senha@1234' },
    });
    expect(second.statusCode).toBe(200);
    expect(token(second)).not.toBe(token(first));
    expect(decodeJwt(token(second)).iat).toBe(
      Math.floor(testApp.clock.now().getTime() / 1000),
    );
  });
  it('consulta e renova após metade da validade', async () => {
    const login = await signIn();
    expect((await session(token(login))).headers['set-cookie']).toBeUndefined();
    testApp.clock.advance({ seconds: 302401 });
    const renewed = await session(token(login));
    expect(renewed.statusCode).toBe(200);
    expect(renewed.headers['cache-control']).toBe('no-store');
    expect(cookie(renewed)).toContain('Max-Age=604800');
    expect(decodeJwt(token(renewed)).iat).toBe(
      Math.floor(testApp.clock.now().getTime() / 1000),
    );
  });
  it('limpa cookie inválido e permite logout sem sessão', async () => {
    expect((await session()).headers['set-cookie']).toBeUndefined();
    const invalid = await session('invalido');
    expect(invalid.json().code).toBe('UNAUTHENTICATED');
    expect(cookie(invalid)).toContain('Max-Age=0');
    const out = await testApp.request({
      method: 'POST',
      url: '/api/auth/sign-out',
      headers: webClientHeaders,
    });
    expect(out.statusCode).toBe(204);
    expect(cookie(out)).toContain('Max-Age=0');
  });
  it('apaga no logout o cadastro pelo Google ainda não concluído', async () => {
    const out = await testApp.request({
      method: 'POST',
      url: '/api/auth/sign-out',
      headers: webClientHeaders,
    });
    const cookies = out.headers['set-cookie'] as string[];
    expect(cookies).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^bookmatch_session=;.*Max-Age=0/),
        expect.stringMatching(
          /^bookmatch_google_signup=;.*Max-Age=0.*Path=\/api\/auth\/google\/sign-up/,
        ),
      ]),
    );
  });
  it('traz a cidade na sessão e a encerra quando a conta é apagada (localidades CA-28, CA-30)', async () => {
    const login = await signIn();
    const before = await session(token(login));
    expect(before.json()).toEqual({
      id: 'user-1',
      name: 'Ana Souza',
      email: 'ana@exemplo.com',
      city: { id: 3550308, name: 'São Paulo', uf: 'SP' },
      photoUrl: null,
      profilePromptPending: true,
    });

    // A migration link_users_to_cities apaga todos os usuários (RN-21).
    testApp.database.users.splice(0);
    const after = await session(token(login));

    expect(after.statusCode).toBe(401);
    expect(after.json().code).toBe('UNAUTHENTICATED');
    expect(cookie(after)).toContain('Max-Age=0');
  });
  it('traz o endereço da foto de perfil atual no login e na sessão (foto-perfil CA-17)', async () => {
    const photoId = '0193a3b2-9d10-7c2e-8f11-3c7d2e9f5a21';
    testApp.database.insertUser({
      id: 'user-2',
      email: 'bia@exemplo.com',
      status: 'ACTIVE',
      passwordHash: await hash('Senha@1234'),
      profilePhotoId: photoId,
    });
    const photoUrl = `/api/users/user-2/profile-photo/${photoId}`;

    const login = await signIn('bia@exemplo.com');

    expect(login.json().photoUrl).toBe(photoUrl);
    expect((await session(token(login))).json().photoUrl).toBe(photoUrl);
  });

  it('recusa token expirado, algoritmo none e usuário inexistente', async () => {
    const secret = new TextEncoder().encode(testConfig.session.secret);
    const now = Math.floor(testApp.clock.now().getTime() / 1000);
    const expired = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('user-1')
      .setIssuedAt(now - 604801)
      .setExpirationTime(now - 1)
      .sign(secret);
    const missing = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('missing')
      .setIssuedAt(now)
      .setExpirationTime(now + 604800)
      .sign(secret);
    for (const value of [
      expired,
      missing,
      'eyJhbGciOiJub25lIn0.eyJzdWIiOiJ1c2VyLTEifQ.',
    ]) {
      const response = await session(value);
      expect(response.statusCode).toBe(401);
      expect(response.json().code).toBe('UNAUTHENTICATED');
      expect(cookie(response)).toContain('Max-Age=0');
    }
  });
  it('recusa sessão de conta que deixou de estar ativa e preserva token após logout', async () => {
    const login = await signIn();
    const value = token(login);
    await testApp.request({
      method: 'POST',
      url: '/api/auth/sign-out',
      headers: webClientHeaders,
    });
    expect((await session(value)).statusCode).toBe(200);
    testApp.database.users[0].status = 'PENDING_VERIFICATION';
    expect((await session(value)).json().code).toBe('UNAUTHENTICATED');
  });
  it('exige CSRF e valida os tipos do corpo', async () => {
    expect(
      (
        await testApp.request({
          method: 'POST',
          url: '/api/auth/sign-in',
          payload: { email: 'ana@exemplo.com', password: 'Senha@1234' },
        })
      ).json().code,
    ).toBe('CSRF_CHECK_FAILED');
    expect(
      (
        await testApp.request({
          method: 'POST',
          url: '/api/auth/sign-in',
          headers: webClientHeaders,
          payload: { email: 'ana@exemplo.com' },
        })
      ).json().code,
    ).toBe('VALIDATION_ERROR');
    expect((await signIn('ana@')).json().code).toBe('INVALID_CREDENTIALS');
  });
});
