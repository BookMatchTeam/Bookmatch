import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import type { User } from '../../../application/entities/user.entity.js';
import type { GetSessionGateway } from '../../../application/usecases/get-session/get-session.gateway.js';
import type { SignInGateway } from '../../../application/usecases/sign-in/sign-in.gateway.js';
import { toUser, userRelations } from './prisma-auth.mapper.js';
import { findUserByEmail } from './prisma-auth.queries.js';

/** Leituras de `users` usadas pelo login e pela consulta da sessão. */
@Injectable()
export class PrismaSessionGateway implements SignInGateway, GetSessionGateway {
  constructor(private readonly prisma: PrismaService) {}

  async changeName(user: User): Promise<boolean> {
    const result = await this.prisma.user.updateMany({
      where: { id: user.id, status: 'ACTIVE' },
      data: { name: user.name.value },
    });
    return result.count > 0;
  }

  findUserByEmail(email: string): Promise<User | null> {
    return findUserByEmail(this.prisma, email);
  }

  async findUserById(id: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({
      where: { id },
      include: userRelations,
    });

    return row === null ? null : toUser(row);
  }
}
