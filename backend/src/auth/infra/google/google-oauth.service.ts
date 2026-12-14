import { createHash, randomBytes } from 'node:crypto';
import { parseCookie, stringifySetCookie } from 'cookie';
import {
  createRemoteJWKSet,
  jwtVerify,
  SignJWT,
  type JWTPayload,
} from 'jose';
import type { Clock } from '../../../shared/application/clock.js';
import type { AppConfig } from '../../../config/app-config.js';
import { GoogleSignUpExpiredException } from '../../application/exceptions/google-sign-up-expired.exception.js';
import { GoogleOAuthFailure } from './google-oauth.failure.js';

const OAUTH_COOKIE = 'bookmatch_google_oauth';
const SIGNUP_COOKIE = 'bookmatch_google_signup';
const jwks = createRemoteJWKSet(
  new URL('https://www.googleapis.com/oauth2/v3/certs'),
);

export interface OAuthState {
  state: string;
  verifier: string;
  from: string;
}
export interface GoogleSignUpState {
  subject: string;
  email: string;
  name: string;
  from: string;
}

export function internalDestination(from: unknown): string {
  return typeof from === 'string' &&
    from.startsWith('/') &&
    !from.startsWith('//') &&
    !Array.from(from).some(
      (character) =>
        character === '\\' ||
        character.charCodeAt(0) < 32 ||
        character.charCodeAt(0) === 127,
    )
    ? from
    : '/descobrir';
}

export class GoogleOAuthService {
  private readonly key: Uint8Array;
  constructor(
    private readonly config: AppConfig,
    private readonly clock: Clock,
    private readonly googleKeys: Parameters<typeof jwtVerify>[1] = jwks,
  ) {
    this.key = new TextEncoder().encode(config.session.secret);
  }

  get frontendUrl(): string {
    return this.config.google.frontendUrl;
  }

  async begin(from: unknown): Promise<{ location: string; cookie: string }> {
    const state = randomBytes(32).toString('base64url');
    const verifier = randomBytes(32).toString('base64url');
    const challenge = createHash('sha256').update(verifier).digest('base64url');
    const token = await this.sign(
      { purpose: 'oauth', state, verifier, from: internalDestination(from) },
      600,
    );
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.search = new URLSearchParams({
      client_id: this.config.google.clientId,
      redirect_uri: this.config.google.redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      code_challenge: challenge,
      code_challenge_method: 'S256',
      // Sempre mostra a escolha de conta: depois de sair do BookMatch, a
      // próxima entrada não reaproveita sozinha a última conta Google.
      prompt: 'select_account',
    }).toString();
    return {
      location: url.toString(),
      cookie: this.cookie(OAUTH_COOKIE, token, 600, '/api/auth/google'),
    };
  }

  async readOAuth(
    header: string | undefined,
    state: unknown,
  ): Promise<OAuthState | null> {
    const token = header ? parseCookie(header)[OAUTH_COOKIE] : undefined;
    const payload = await this.verify(token, 'oauth');
    if (
      !payload ||
      typeof state !== 'string' ||
      payload.state !== state ||
      typeof payload.verifier !== 'string' ||
      typeof payload.from !== 'string'
    )
      return null;
    return {
      state,
      verifier: payload.verifier,
      from: internalDestination(payload.from),
    };
  }

  async exchange(
    code: string,
    verifier: string,
  ): Promise<{
    subject: string;
    email: string;
    name: string;
    verified: boolean;
  }> {
    const idToken = await this.requestIdToken(code, verifier);
    let payload: JWTPayload;
    try {
      ({ payload } = await jwtVerify(idToken, this.googleKeys, {
        algorithms: ['RS256'],
        issuer: ['https://accounts.google.com', 'accounts.google.com'],
        audience: this.config.google.clientId,
        currentDate: this.clock.now(),
        requiredClaims: ['exp'],
      }));
    } catch (error) {
      throw new GoogleOAuthFailure(
        'invalid_id_token',
        { cause: errorCode(error) },
        { cause: error },
      );
    }
    if (!payload.sub || typeof payload.email !== 'string' || !payload.email)
      throw new GoogleOAuthFailure('invalid_id_token', {
        cause: 'missing_sub_or_email',
      });
    return {
      subject: payload.sub,
      email: payload.email,
      name: typeof payload.name === 'string' ? payload.name : '',
      verified: payload.email_verified === true,
    };
  }

  private async requestIdToken(code: string, verifier: string): Promise<string> {
    let response: Response;
    try {
      response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: this.config.google.clientId,
          client_secret: this.config.google.clientSecret,
          redirect_uri: this.config.google.redirectUri,
          grant_type: 'authorization_code',
          code_verifier: verifier,
        }),
        signal: AbortSignal.timeout(10_000),
      });
    } catch (error) {
      throw new GoogleOAuthFailure(
        'token_request_unreachable',
        { cause: errorCode(error) },
        { cause: error },
      );
    }
    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      throw new GoogleOAuthFailure('token_request_rejected', {
        status: response.status,
        googleError: googleErrorCode(data),
      });
    }
    if (
      !data ||
      typeof data !== 'object' ||
      !('id_token' in data) ||
      typeof data.id_token !== 'string'
    )
      throw new GoogleOAuthFailure('missing_id_token');
    return data.id_token;
  }

  async issueSignUp(data: GoogleSignUpState): Promise<string> {
    const token = await this.sign({ purpose: 'signup', ...data }, 1800);
    return this.cookie(SIGNUP_COOKIE, token, 1800, '/api/auth/google/sign-up');
  }

  async readSignUp(header: string | undefined): Promise<GoogleSignUpState> {
    const token = header ? parseCookie(header)[SIGNUP_COOKIE] : undefined;
    const payload = await this.verify(token, 'signup');
    if (
      !payload ||
      typeof payload.subject !== 'string' ||
      !payload.subject ||
      typeof payload.email !== 'string' ||
      !payload.email ||
      typeof payload.name !== 'string' ||
      typeof payload.from !== 'string'
    )
      throw new GoogleSignUpExpiredException();
    return {
      subject: payload.subject,
      email: payload.email,
      name: payload.name,
      from: internalDestination(payload.from),
    };
  }

  clearOAuth(): string {
    return this.cookie(OAUTH_COOKIE, '', 0, '/api/auth/google');
  }
  clearSignUp(): string {
    return this.cookie(SIGNUP_COOKIE, '', 0, '/api/auth/google/sign-up');
  }

  private cookie(
    name: string,
    value: string,
    maxAge: number,
    path: string,
  ): string {
    return stringifySetCookie({
      name,
      value,
      maxAge,
      path,
      httpOnly: true,
      sameSite: 'lax',
      secure: this.config.session.cookieSecure,
    });
  }

  private async sign(
    payload: Record<string, unknown>,
    seconds: number,
  ): Promise<string> {
    const now = Math.floor(this.clock.now().getTime() / 1000);
    return new SignJWT(payload)
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt(now)
      .setExpirationTime(now + seconds)
      .sign(this.key);
  }

  private async verify(
    token: string | undefined,
    purpose: string,
  ): Promise<Record<string, unknown> | null> {
    if (!token) return null;
    try {
      const { payload } = await jwtVerify(token, this.key, {
        algorithms: ['HS256'],
        currentDate: this.clock.now(),
      });
      if (
        payload.purpose !== purpose ||
        typeof payload.exp !== 'number' ||
        payload.exp <= Math.floor(this.clock.now().getTime() / 1000)
      )
        return null;
      return payload;
    } catch {
      return null;
    }
  }
}

/** Código curto e seguro de um erro (`ERR_JWT_EXPIRED`, `TimeoutError`...). */
function errorCode(error: unknown): string {
  if (error instanceof Error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === 'string' ? code : error.name;
  }
  return 'unknown';
}

/**
 * O campo `error` da resposta do Google (`invalid_client`,
 * `redirect_uri_mismatch`...). A `error_description` fica de fora: é texto
 * livre e não ajuda a decidir nada.
 */
function googleErrorCode(data: unknown): string {
  if (
    data &&
    typeof data === 'object' &&
    'error' in data &&
    typeof data.error === 'string' &&
    /^[a-z_]{1,64}$/.test(data.error)
  )
    return data.error;
  return 'unknown';
}
