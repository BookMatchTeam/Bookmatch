import { parseCookie, stringifySetCookie } from 'cookie';
import { SESSION_SECONDS } from './session-token.service.js';

/** Nome do cookie que carrega o JWT da sessão (RN-09). */
export const SESSION_COOKIE = 'bookmatch_session';

/**
 * Lê e monta o cookie de sessão. Os atributos seguem a RN-09: `HttpOnly`,
 * `SameSite=Lax`, `Path=/`, sem `Domain` e `Secure` conforme a configuração.
 */
export class SessionCookies {
  constructor(private readonly secure: boolean) {}

  /** Valor do cookie de sessão no header `Cookie`, se ele veio. */
  read(cookieHeader: string | undefined): string | undefined {
    return cookieHeader ? parseCookie(cookieHeader)[SESSION_COOKIE] : undefined;
  }

  /** `Set-Cookie` com um token recém-emitido, válido por 7 dias (RN-08). */
  issue(token: string): string {
    return this.serialize(token, SESSION_SECONDS);
  }

  /** `Set-Cookie` que apaga a sessão do navegador (RN-15, RN-17). */
  clear(): string {
    return this.serialize('', 0);
  }

  private serialize(value: string, maxAge: number): string {
    return stringifySetCookie({
      name: SESSION_COOKIE,
      value,
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge,
      secure: this.secure,
    });
  }
}
