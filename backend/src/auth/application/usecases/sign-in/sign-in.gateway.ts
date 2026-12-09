import type { User } from '../../entities/user.entity.js';

export interface SignInGateway {
  /** Busca pelo e-mail já normalizado (RN-01). */
  findUserByEmail(email: string): Promise<User | null>;
}
