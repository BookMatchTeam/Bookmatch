import type { User } from '../../entities/user.entity.js';

export interface ChangeNameGateway {
  findUserById(userId: string): Promise<User | null>;
  changeName(user: User): Promise<boolean>;
}
