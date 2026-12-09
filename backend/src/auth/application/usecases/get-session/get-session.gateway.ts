import type { User } from '../../entities/user.entity.js';

export interface GetSessionGateway {
  findUserById(id: string): Promise<User | null>;
}
