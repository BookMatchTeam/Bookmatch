import { randomBytes } from 'node:crypto';
import { argon2id, hash, verify } from 'argon2';
import type { Password } from '../../application/entities/vo/password.vo.js';
import type { PasswordHasher } from '../../application/usecases/create-account/password-hasher.gateway.js';
import type { PasswordVerifier } from '../../application/usecases/sign-in/password-verifier.gateway.js';

/** Parâmetros de todo hash de senha: Argon2id com os padrões da biblioteca. */
const ARGON2_OPTIONS = { type: argon2id } as const;

/**
 * Hash Argon2id das senhas (cadastro RN-10) e conferência no login
 * (login RN-02).
 */
export class Argon2PasswordHasher implements PasswordHasher, PasswordVerifier {
  hash(password: Password): Promise<string> {
    return hash(password.value, ARGON2_OPTIONS);
  }

  verify(passwordHash: string, password: string): Promise<boolean> {
    return verify(passwordHash, password);
  }
}

/**
 * Hash de uma senha aleatória, gerado na subida com os mesmos parâmetros dos
 * hashes reais. O login o confere quando o e-mail não tem cadastro, para que
 * o tempo de resposta não revele quais e-mails têm conta (login RN-04).
 */
export function createDummyPasswordHash(): Promise<string> {
  return hash(randomBytes(32).toString('hex'), ARGON2_OPTIONS);
}
