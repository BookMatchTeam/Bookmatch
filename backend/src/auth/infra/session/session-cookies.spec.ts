import { SessionCookies } from './session-cookies.js';

describe('SessionCookies', () => {
  it('grava o token com os atributos da RN-09 (CA-01, CA-14)', () => {
    const cookie = new SessionCookies(false).issue('jwt');

    expect(cookie).toBe(
      'bookmatch_session=jwt; Max-Age=604800; Path=/; HttpOnly; SameSite=Lax',
    );
  });

  it('inclui Secure quando configurado (CA-13)', () => {
    expect(new SessionCookies(true).issue('jwt')).toContain('; Secure');
  });

  it('apaga com valor vazio e Max-Age=0, mantendo os atributos (RN-15)', () => {
    expect(new SessionCookies(true).clear()).toBe(
      'bookmatch_session=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax',
    );
  });

  it('lê o cookie de sessão entre outros cookies', () => {
    const cookies = new SessionCookies(false);

    expect(cookies.read('a=1; bookmatch_session=jwt; b=2')).toBe('jwt');
    expect(cookies.read('a=1')).toBeUndefined();
    expect(cookies.read(undefined)).toBeUndefined();
  });
});
