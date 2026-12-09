import type { User } from '../../entities/user.entity.js';

export interface GoogleSignInGateway {
  findUserByGoogleSubject(subject: string): Promise<User | null>;
  /** Recebe o e-mail já normalizado. */
  findUserByEmail(email: string): Promise<User | null>;
  /**
   * Grava o vínculo e o status da conta. Lança
   * `EmailAlreadyRegisteredException` se outra entrada vinculou a conta antes.
   */
  linkGoogle(user: User): Promise<void>;
}
