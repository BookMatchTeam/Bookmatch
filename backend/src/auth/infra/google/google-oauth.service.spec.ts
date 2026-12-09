import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { FixedClock } from '../../../shared/testing/fixed-clock.js';
import { testConfig } from '../../../../test/support/test-app.js';
import { GoogleOAuthFailure } from './google-oauth.failure.js';
import {
  GoogleOAuthService,
  internalDestination,
} from './google-oauth.service.js';

describe('GoogleOAuthService', () => {
  const now = new Date('2026-12-09T12:00:00Z');
  afterEach(() => vi.unstubAllGlobals());

  it('aceita apenas caminhos internos e expira o cadastro após 30 minutos', async () => {
    const clock = new FixedClock(now);
    const service = new GoogleOAuthService(testConfig, clock);
    expect(internalDestination('https://other.example')).toBe('/descobrir');
    expect(internalDestination('//other.example')).toBe('/descobrir');
    expect(internalDestination('/perfil')).toBe('/perfil');
    const cookie = await service.issueSignUp({
      subject: 'sub-1',
      email: 'ana@example.com',
      name: 'Ana',
      from: '/perfil',
    });
    const header = cookie.split(';')[0];
    expect(await service.readSignUp(header)).toMatchObject({
      email: 'ana@example.com',
      from: '/perfil',
    });
    clock.advance({ minutes: 30, seconds: 1 });
    await expect(service.readSignUp(header)).rejects.toMatchObject({
      code: 'GOOGLE_SIGN_UP_EXPIRED',
    });
  });

  describe('exchange', () => {
    let service: GoogleOAuthService;
    let privateKey: CryptoKey;
    const fetchMock = vi.fn<typeof fetch>();

    beforeEach(async () => {
      const pair = await generateKeyPair('RS256');
      privateKey = pair.privateKey;
      const key = {
        ...(await exportJWK(pair.publicKey)),
        kid: 'test-key',
        alg: 'RS256',
        use: 'sig',
      };
      service = new GoogleOAuthService(
        testConfig,
        new FixedClock(now),
        createLocalJWKSet({ keys: [key] }),
      );
      fetchMock.mockReset();
      vi.stubGlobal('fetch', fetchMock);
    });

    const sign = async (
      options: {
        issuer?: string;
        audience?: string;
        expiration?: number;
        subject?: string;
        email?: string;
        verified?: boolean;
      } = {},
    ) =>
      new SignJWT({
        email: options.email ?? 'ana@example.com',
        email_verified: options.verified ?? true,
        name: 'Ana',
      })
        .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
        .setIssuer(options.issuer ?? 'https://accounts.google.com')
        .setAudience(options.audience ?? testConfig.google.clientId)
        .setSubject(options.subject ?? 'sub-1')
        .setExpirationTime(
          options.expiration ?? Math.floor(now.getTime() / 1000) + 600,
        )
        .sign(privateKey);
    const respond = (body: unknown, status = 200) =>
      fetchMock.mockResolvedValue(
        new Response(JSON.stringify(body), { status }),
      );
    const exchangeToken = async (token: string) => {
      respond({ id_token: token });
      return service.exchange('code', 'verifier');
    };

    it('troca o código com PKCE e devolve a identidade do ID token', async () => {
      expect(await exchangeToken(await sign())).toEqual({
        subject: 'sub-1',
        email: 'ana@example.com',
        name: 'Ana',
        verified: true,
      });
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe('https://oauth2.googleapis.com/token');
      const body = new URLSearchParams(String(init?.body));
      expect(body.get('code')).toBe('code');
      expect(body.get('code_verifier')).toBe('verifier');
      expect(body.get('grant_type')).toBe('authorization_code');
      expect(body.get('redirect_uri')).toBe(testConfig.google.redirectUri);
    });

    it('devolve verified=false quando o Google não confirmou o e-mail', async () => {
      expect(
        (await exchangeToken(await sign({ verified: false }))).verified,
      ).toBe(false);
    });

    it.each([
      ['audience de outro app', { audience: 'another-app' }],
      ['outro emissor', { issuer: 'https://other.example' }],
      ['token vencido', { expiration: Math.floor(now.getTime() / 1000) - 1 }],
      ['sem sub', { subject: '' }],
      ['sem e-mail', { email: '' }],
    ])('recusa ID token com %s (CA-08)', async (_case, options) => {
      await expect(exchangeToken(await sign(options))).rejects.toMatchObject({
        reason: 'invalid_id_token',
      });
    });

    it('recusa ID token com assinatura inválida (CA-08)', async () => {
      const valid = await sign();
      await expect(
        exchangeToken(`${valid.slice(0, -2)}xx`),
      ).rejects.toMatchObject({ reason: 'invalid_id_token' });
    });

    it('informa o código de erro do Google quando a troca é recusada (CA-07)', async () => {
      respond({ error: 'invalid_client', error_description: 'segredo' }, 401);

      const failure = await service.exchange('code', 'verifier').then(
        () => null,
        (error: unknown) => error,
      );

      expect(failure).toBeInstanceOf(GoogleOAuthFailure);
      expect(failure).toMatchObject({
        reason: 'token_request_rejected',
        details: { status: 401, googleError: 'invalid_client' },
      });
      expect(JSON.stringify((failure as GoogleOAuthFailure).details)).not.toContain(
        'segredo',
      );
    });

    it('informa quando o Google está fora do ar (CA-07)', async () => {
      fetchMock.mockRejectedValue(new TypeError('fetch failed'));

      await expect(service.exchange('code', 'verifier')).rejects.toMatchObject({
        reason: 'token_request_unreachable',
      });
    });

    it('informa quando a resposta do Google não traz ID token', async () => {
      respond({ access_token: 'x' });

      await expect(service.exchange('code', 'verifier')).rejects.toMatchObject({
        reason: 'missing_id_token',
      });
    });
  });
});
