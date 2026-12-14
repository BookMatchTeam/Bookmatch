import { Logger } from '@nestjs/common';
import { hash } from 'argon2';
import { GoogleOAuthFailure } from '../../src/auth/infra/google/google-oauth.failure.js';
import { GoogleOAuthService } from '../../src/auth/infra/google/google-oauth.service.js';
import {
  createAuthTestApp,
  type AuthTestApp,
} from '../support/auth-test-app.js';
import { webClientHeaders } from '../support/test-app.js';

const FRONTEND = 'http://localhost:5173';

interface Identity {
  subject: string;
  email: string;
  name: string;
  verified: boolean;
}

describe('login Google (e2e)', () => {
  let testApp: AuthTestApp;

  beforeEach(async () => {
    testApp = await createAuthTestApp();
  });
  afterEach(async () => {
    await testApp.app.close();
    vi.restoreAllMocks();
  });

  const setCookies = (response: { headers: Record<string, unknown> }) =>
    [response.headers['set-cookie'] ?? []].flat().map(String);
  const cookieValue = (
    response: { headers: Record<string, unknown> },
    name: string,
  ) =>
    setCookies(response)
      .find((value) => value.startsWith(`${name}=`))
      ?.split(';')[0];

  const cookieLine = (
    response: { headers: Record<string, unknown> },
    name: string,
  ) => setCookies(response).find((value) => value.startsWith(`${name}=`)) ?? '';

  async function start(from = '/perfil') {
    const response = await testApp.request({
      method: 'GET',
      url: `/api/auth/google?from=${encodeURIComponent(from)}`,
    });
    const location = new URL(String(response.headers.location));
    return {
      response,
      location,
      state: location.searchParams.get('state') ?? '',
      cookie: cookieValue(response, 'bookmatch_google_oauth') ?? '',
    };
  }

  function googleReturns(identity: Partial<Identity>) {
    vi.spyOn(testApp.app.get(GoogleOAuthService), 'exchange').mockResolvedValue(
      {
        subject: 'sub-1',
        email: 'ana@example.com',
        name: 'Ana Souza',
        verified: true,
        ...identity,
      },
    );
  }

  async function callback(query: string, cookie?: string) {
    return testApp.request({
      method: 'GET',
      url: `/api/auth/google/callback?${query}`,
      headers: cookie ? { cookie } : {},
    });
  }

  /** Inicia, devolve do Google com um código e segue até o redirecionamento. */
  async function completeFlow(from = '/perfil') {
    const started = await start(from);
    return callback(`code=x&state=${started.state}`, started.cookie);
  }

  function spyLogs() {
    return {
      warn: vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {}),
      error: vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {}),
    };
  }

  describe('início e retorno', () => {
    it('inicia com PKCE e cookie temporário (CA-01)', async () => {
      const { response, location } = await start();

      expect(response.statusCode).toBe(302);
      expect(location.host).toBe('accounts.google.com');
      expect(location.searchParams.get('code_challenge_method')).toBe('S256');
      expect(location.searchParams.get('scope')).toBe('openid email profile');
      // O Google sempre mostra a escolha de conta, mesmo com uma só logada.
      expect(location.searchParams.get('prompt')).toBe('select_account');
      const oauthCookie = cookieLine(response, 'bookmatch_google_oauth');
      expect(oauthCookie).toContain('Max-Age=600');
      expect(oauthCookie).toContain('Path=/api/auth/google');
      expect(oauthCookie).toContain('HttpOnly');
      expect(oauthCookie).toContain('SameSite=Lax');
      expect(oauthCookie).not.toContain('Domain');
    });

    it('recusa state diferente, apaga o cookie e registra o motivo (CA-04)', async () => {
      const logs = spyLogs();
      const { cookie } = await start();

      const response = await callback('code=x&state=invalid', cookie);

      expect(response.statusCode).toBe(302);
      expect(response.headers.location).toBe(
        `${FRONTEND}/entrar?google=falhou`,
      );
      expect(setCookies(response).join()).toContain('Max-Age=0');
      expect(cookieValue(response, 'bookmatch_session')).toBeUndefined();
      expect(logs.warn).toHaveBeenCalledWith({
        event: 'google_sign_in_failed',
        reason: 'invalid_state',
      });
    });

    it('recusa o retorno sem o cookie temporário (CA-05)', async () => {
      const logs = spyLogs();
      const { state } = await start();

      const response = await callback(`code=x&state=${state}`);

      expect(response.headers.location).toBe(
        `${FRONTEND}/entrar?google=falhou`,
      );
      expect(cookieValue(response, 'bookmatch_session')).toBeUndefined();
      expect(logs.warn).toHaveBeenCalledWith({
        event: 'google_sign_in_failed',
        reason: 'invalid_state',
      });
    });

    it('recusa o retorno com o cookie temporário vencido (CA-05)', async () => {
      spyLogs();
      googleReturns({});
      const { state, cookie } = await start();
      testApp.clock.advance({ minutes: 10, seconds: 1 });

      const response = await callback(`code=x&state=${state}`, cookie);

      expect(response.headers.location).toBe(
        `${FRONTEND}/entrar?google=falhou`,
      );
      expect(cookieValue(response, 'bookmatch_session')).toBeUndefined();
    });

    it('volta como cancelado quando a pessoa nega no Google (CA-06)', async () => {
      const started = await start();

      const response = await callback(
        `error=access_denied&state=${started.state}`,
        started.cookie,
      );

      expect(response.headers.location).toBe(
        `${FRONTEND}/entrar?google=cancelado`,
      );
    });

    it('registra o erro do Google e o motivo da troca recusada (CA-07)', async () => {
      const logs = spyLogs();
      vi.spyOn(
        testApp.app.get(GoogleOAuthService),
        'exchange',
      ).mockRejectedValue(
        new GoogleOAuthFailure('token_request_rejected', {
          status: 401,
          googleError: 'invalid_client',
        }),
      );

      const response = await completeFlow();

      expect(response.headers.location).toBe(
        `${FRONTEND}/entrar?google=falhou`,
      );
      expect(cookieValue(response, 'bookmatch_session')).toBeUndefined();
      expect(logs.error).toHaveBeenCalledWith({
        event: 'google_sign_in_failed',
        reason: 'token_request_rejected',
        status: 401,
        googleError: 'invalid_client',
      });
    });

    it('registra falha inesperada com a pilha, sem dados da pessoa', async () => {
      const logs = spyLogs();
      googleReturns({});
      vi.spyOn(testApp.database, 'findUserByGoogleSubject').mockRejectedValue(
        new Error('banco fora do ar'),
      );

      const response = await completeFlow();

      expect(response.headers.location).toBe(
        `${FRONTEND}/entrar?google=falhou`,
      );
      expect(logs.error).toHaveBeenCalledWith(
        { event: 'google_sign_in_failed', reason: 'unexpected' },
        expect.stringContaining('banco fora do ar'),
      );
      expect(JSON.stringify(logs.error.mock.calls)).not.toContain(
        'ana@example.com',
      );
    });

    it('recusa e-mail não verificado sem criar nem alterar conta (CA-09)', async () => {
      testApp.database.insertUser({
        id: 'user-1',
        email: 'ana@example.com',
        status: 'PENDING_VERIFICATION',
      });
      googleReturns({ verified: false });

      const response = await completeFlow();

      expect(response.headers.location).toBe(
        `${FRONTEND}/entrar?google=email-nao-verificado`,
      );
      expect(testApp.database.users).toHaveLength(1);
      expect(testApp.database.users[0].status).toBe('PENDING_VERIFICATION');
    });
  });

  describe('conta existente', () => {
    it('entra em conta vinculada e preserva o destino (CA-02, CA-10)', async () => {
      testApp.database.insertUser({
        id: 'user-1',
        email: 'ana@example.com',
        googleSubject: 'sub-1',
        status: 'ACTIVE',
      });
      googleReturns({});

      const response = await completeFlow('/perfil');

      expect(response.headers.location).toBe(`${FRONTEND}/perfil`);
      const session = cookieLine(response, 'bookmatch_session');
      expect(session).toContain('HttpOnly');
      expect(session).toContain('SameSite=Lax');
      expect(session).toMatch(/Path=\/(;|$)/);
      expect(session).not.toContain('Domain');
    });

    it('vincula pelo e-mail e a senha continua entrando (CA-12)', async () => {
      testApp.database.insertUser({
        id: 'user-1',
        email: 'ana@example.com',
        passwordHash: await hash('Senha@1234'),
        status: 'ACTIVE',
      });
      googleReturns({ email: 'Ana@Example.com' });

      const response = await completeFlow();

      expect(response.headers.location).toBe(`${FRONTEND}/perfil`);
      expect(testApp.database.users[0].googleSubject).toBe('sub-1');
      const signIn = await testApp.request({
        method: 'POST',
        url: '/api/auth/sign-in',
        headers: webClientHeaders,
        payload: { email: 'ana@example.com', password: 'Senha@1234' },
      });
      expect(signIn.statusCode).toBe(200);
    });

    it('não altera conta ligada a outro subject (CA-14)', async () => {
      testApp.database.insertUser({
        id: 'user-1',
        email: 'ana@example.com',
        googleSubject: 'other',
        status: 'ACTIVE',
      });
      googleReturns({});

      const response = await completeFlow();

      expect(response.headers.location).toBe(
        `${FRONTEND}/entrar?google=conta-vinculada`,
      );
      expect(testApp.database.users[0].googleSubject).toBe('other');
    });
  });

  describe('cadastro pelo Google', () => {
    const payload = {
      name: 'Ana Silva',
      cityId: 3550308,
      acceptedTerms: true,
    };

    async function signUpCookie(from = '/matches') {
      googleReturns({ email: ' Ana@Example.com ' });
      const response = await completeFlow(from);
      // O cadastro é concluído no pop-up da área logada, no próprio destino.
      expect(response.headers.location).toBe(`${FRONTEND}${from}`);
      expect(testApp.database.users).toHaveLength(0);
      const signUp = cookieLine(response, 'bookmatch_google_signup');
      expect(signUp).toContain('Max-Age=1800');
      expect(signUp).toContain('Path=/api/auth/google/sign-up');
      expect(signUp).toContain('HttpOnly');
      expect(signUp).toContain('SameSite=Lax');
      return cookieValue(response, 'bookmatch_google_signup') ?? '';
    }

    const postSignUp = (cookie: string, body: object = payload) =>
      testApp.request({
        method: 'POST',
        url: '/api/auth/google/sign-up',
        headers: { ...webClientHeaders, cookie },
        payload: body,
      });

    it('guarda o cadastro com e-mail normalizado e nome do Google (CA-15, CA-16)', async () => {
      const cookie = await signUpCookie();

      const response = await testApp.request({
        method: 'GET',
        url: '/api/auth/google/sign-up',
        headers: { cookie },
      });

      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.json()).toEqual({
        email: 'ana@example.com',
        name: 'Ana Souza',
        from: '/matches',
      });
    });

    it('conclui o cadastro e abre a sessão (CA-17)', async () => {
      const cookie = await signUpCookie();

      const response = await postSignUp(cookie);

      expect(response.statusCode).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.json()).toEqual({
        id: expect.any(String),
        name: 'Ana Silva',
        email: 'ana@example.com',
        city: { id: 3550308, name: 'São Paulo', uf: 'SP' },
        photoUrl: null,
        profilePromptPending: true,
      });
      expect(cookieValue(response, 'bookmatch_session')).toBeDefined();
      expect(setCookies(response).join()).toMatch(
        /bookmatch_google_signup=;.*Max-Age=0/,
      );
      expect(testApp.database.users[0]).toMatchObject({
        googleSubject: 'sub-1',
        passwordHash: null,
        status: 'ACTIVE',
      });
    });

    it.each([
      [{ name: 'A' }, 'INVALID_NAME'],
      [{ cityId: 9999999 }, 'INVALID_CITY'],
      [{ cityId: '3550308' }, 'VALIDATION_ERROR'],
      [{ cityId: undefined }, 'VALIDATION_ERROR'],
      [{ acceptedTerms: false }, 'TERMS_NOT_ACCEPTED'],
    ])('recusa %o com 422 sem criar conta (CA-18)', async (change, code) => {
      const cookie = await signUpCookie();

      const response = await postSignUp(cookie, { ...payload, ...change });

      expect(response.statusCode).toBe(422);
      expect(response.json().code).toBe(code);
      expect(testApp.database.users).toHaveLength(0);
    });

    it('recusa cadastro ausente (CA-19)', async () => {
      const get = await testApp.request({
        method: 'GET',
        url: '/api/auth/google/sign-up',
      });
      const post = await postSignUp('');

      expect(get.statusCode).toBe(401);
      expect(get.json().code).toBe('GOOGLE_SIGN_UP_EXPIRED');
      expect(post.statusCode).toBe(401);
      expect(post.json().code).toBe('GOOGLE_SIGN_UP_EXPIRED');
    });

    it('recusa e-mail que ganhou conta depois do retorno (CA-20)', async () => {
      const cookie = await signUpCookie();
      testApp.database.insertUser({
        id: 'another-user',
        email: 'ana@example.com',
        status: 'ACTIVE',
      });

      const response = await postSignUp(cookie);

      expect(response.statusCode).toBe(409);
      expect(response.json().code).toBe('EMAIL_ALREADY_REGISTERED');
      expect(testApp.database.users).toHaveLength(1);
    });

    it('exige o cabeçalho do cliente web (CA-21)', async () => {
      const cookie = await signUpCookie();

      const response = await testApp.request({
        method: 'POST',
        url: '/api/auth/google/sign-up',
        headers: { cookie },
        payload,
      });

      expect(response.statusCode).toBe(403);
      expect(response.json().code).toBe('CSRF_CHECK_FAILED');
    });
  });
});
