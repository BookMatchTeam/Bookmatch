import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import type { User } from '../../../application/entities/user.entity.js';
import type { GetSessionGateway } from '../../../application/usecases/get-session/get-session.gateway.js';
import type { SignInGateway } from '../../../application/usecases/sign-in/sign-in.gateway.js';
import { toUser, withAcceptedTermsVersions } from './prisma-auth.mapper.js';
import { findUserByEmail } from './prisma-auth.queries.js';

/** Leituras de `users` usadas pelo login e pela consulta da sessão. */
@Injectable()
export class PrismaSessionGateway implements SignInGateway, GetSessionGateway {
  constructor(private readonly prisma: PrismaService) {}

  findUserByEmail(email: string): Promise<User | null> {
    return findUserByEmail(this.prisma, email);
  }

  async findUserById(id: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({
      where: { id },
      include: withAcceptedTermsVersions,
    });

    return row === null ? null : toUser(row);
  }
}
