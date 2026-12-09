import { SignJWT, jwtVerify } from 'jose';
import type { Clock } from '../../../shared/application/clock.js';

/** Validade do JWT da sessão: 7 dias (RN-08). */
export const SESSION_SECONDS = 604_800;

/** Claims de um JWT de sessão válido (RN-07). */
export interface SessionClaims {
  readonly sub: string;
  readonly iat: number;
  readonly exp: number;
}

/** Emite e confere o JWT da sessão, assinado com HS256 (RN-07, RN-11). */
export class SessionTokenService {
  private readonly key: Uint8Array;

  constructor(
    secret: string,
    private readonly clock: Clock,
  ) {
    this.key = new TextEncoder().encode(secret);
  }

  /** Emite um token só com `sub`, `iat` e `exp` (RN-07, RN-08). */
  async issue(sub: string): Promise<string> {
    const iat = this.nowInSeconds();

    return new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(sub)
      .setIssuedAt(iat)
      .setExpirationTime(iat + SESSION_SECONDS)
      .sign(this.key);
  }

  /** Devolve as claims de um token válido, ou `null` (RN-11). */
  async verify(token: string): Promise<SessionClaims | null> {
    try {
      const { payload } = await jwtVerify(token, this.key, {
        algorithms: ['HS256'],
        currentDate: this.clock.now(),
      });

      if (
        typeof payload.sub !== 'string' ||
        payload.sub === '' ||
        typeof payload.iat !== 'number' ||
        typeof payload.exp !== 'number' ||
        payload.exp <= this.nowInSeconds()
      ) {
        return null;
      }

      return { sub: payload.sub, iat: payload.iat, exp: payload.exp };
    } catch {
      return null;
    }
  }

  /** Token emitido há mais da metade da validade (RN-13). */
  shouldRenew(claims: SessionClaims): boolean {
    return this.nowInSeconds() - claims.iat > SESSION_SECONDS / 2;
  }

  private nowInSeconds(): number {
    return Math.floor(this.clock.now().getTime() / 1000);
  }
}
