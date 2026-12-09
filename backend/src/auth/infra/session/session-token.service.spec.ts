import { decodeJwt, decodeProtectedHeader, SignJWT } from 'jose';
import { FixedClock } from '../../../shared/testing/fixed-clock.js';
import {
  SessionTokenService,
  SESSION_SECONDS,
} from './session-token.service.js';

const secret = 'segredo-de-teste-com-mais-de-32-caracteres';
const start = new Date('2026-11-16T10:00:00.000Z');

function setup() {
  const clock = new FixedClock(start);
  const service = new SessionTokenService(secret, clock);

  return { clock, service };
}

function signed(claims: { sub?: string }, key = secret) {
  const now = Math.floor(start.getTime() / 1000);
  const jwt = new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(now)
    .setExpirationTime(now + 100);

  if (claims.sub !== undefined) {
    jwt.setSubject(claims.sub);
  }

  return jwt.sign(new TextEncoder().encode(key));
}

describe('SessionTokenService', () => {
  it('emite HS256 só com sub, iat e exp, válido por 7 dias (CA-11)', async () => {
    const { clock, service } = setup();
    const token = await service.issue('user-1');
    const claims = decodeJwt(token);

    expect(decodeProtectedHeader(token).alg).toBe('HS256');
    expect(Object.keys(claims).sort()).toEqual(['exp', 'iat', 'sub']);
    expect(claims.sub).toBe('user-1');
    expect(claims.iat).toBe(Math.floor(clock.now().getTime() / 1000));
    expect(claims.exp! - claims.iat!).toBe(SESSION_SECONDS);
  });

  it('aceita o próprio token e devolve as claims (RN-11)', async () => {
    const { service } = setup();

    await expect(
      service.verify(await service.issue('user-1')),
    ).resolves.toMatchObject({ sub: 'user-1' });
  });

  it('recusa token assinado com outra chave (CA-20)', async () => {
    const { service } = setup();
    const token = await signed(
      { sub: 'user-1' },
      'outro-segredo-com-mais-de-32-caracteres',
    );

    await expect(service.verify(token)).resolves.toBeNull();
  });

  it('recusa token com o payload alterado (CA-20)', async () => {
    const { service } = setup();
    const [header, , signature] = (await service.issue('user-1')).split('.');
    const forgedPayload = Buffer.from(
      JSON.stringify({ sub: 'user-2', iat: 1, exp: 9_999_999_999 }),
    ).toString('base64url');

    await expect(
      service.verify(`${header}.${forgedPayload}.${signature}`),
    ).resolves.toBeNull();
  });

  it('recusa token sem sub (RN-11)', async () => {
    const { service } = setup();

    await expect(service.verify(await signed({}))).resolves.toBeNull();
  });

  it('recusa token com algoritmo none (CA-21)', async () => {
    const { service } = setup();
    const none = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from(
      '{"sub":"user-1"}',
    ).toString('base64url')}.`;

    await expect(service.verify(none)).resolves.toBeNull();
  });

  it('recusa token vencido pelo horário do Clock (CA-18)', async () => {
    const { clock, service } = setup();
    const token = await service.issue('user-1');

    clock.advance({ seconds: SESSION_SECONDS - 1 });
    await expect(service.verify(token)).resolves.not.toBeNull();
    clock.advance({ seconds: 1 });
    await expect(service.verify(token)).resolves.toBeNull();
  });

  it('renova só depois de 3 dias e 12 horas (RN-13)', async () => {
    const { clock, service } = setup();
    const claims = (await service.verify(await service.issue('user-1')))!;

    clock.advance({ seconds: SESSION_SECONDS / 2 });
    expect(service.shouldRenew(claims)).toBe(false);
    clock.advance({ seconds: 1 });
    expect(service.shouldRenew(claims)).toBe(true);
  });
});
