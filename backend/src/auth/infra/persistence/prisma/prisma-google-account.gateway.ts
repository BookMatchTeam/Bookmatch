import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import type { User } from '../../../application/entities/user.entity.js';
import type { City } from '../../../application/entities/vo/city.vo.js';
import type { TermsAcceptance } from '../../../application/entities/terms-acceptance.entity.js';
import type { CompleteGoogleSignUpGateway } from '../../../application/usecases/complete-google-sign-up/complete-google-sign-up.gateway.js';
import type { GoogleSignInGateway } from '../../../application/usecases/google-sign-in/google-sign-in.gateway.js';
import { EmailAlreadyRegisteredException } from '../../../application/exceptions/email-already-registered.exception.js';
import {
  isUniqueConstraintViolation,
  toTermsAcceptanceRow,
  toUser,
  userRelations,
} from './prisma-auth.mapper.js';
import { findCityById } from './prisma-auth.queries.js';

@Injectable()
export class PrismaGoogleAccountGateway
  implements GoogleSignInGateway, CompleteGoogleSignUpGateway
{
  constructor(private readonly prisma: PrismaService) {}

  findCityById(id: number): Promise<City | null> {
    return findCityById(this.prisma, id);
  }

  async findUserByGoogleSubject(subject: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({
      where: { googleSubject: subject },
      include: userRelations,
    });
    return row ? toUser(row) : null;
  }

  async findUserByEmail(email: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({
      where: { email },
      include: userRelations,
    });
    return row ? toUser(row) : null;
  }

  async linkGoogle(user: User): Promise<void> {
    try {
      const result = await this.prisma.user.updateMany({
        where: {
          id: user.id,
          OR: [{ googleSubject: null }, { googleSubject: user.googleSubject }],
        },
        data: { googleSubject: user.googleSubject, status: 'ACTIVE' },
      });
      if (result.count === 0) throw new EmailAlreadyRegisteredException();
    } catch (error) {
      if (isUniqueConstraintViolation(error))
        throw new EmailAlreadyRegisteredException({ cause: error });
      throw error;
    }
  }

  async createGoogleAccount(
    user: User,
    termsAcceptance: TermsAcceptance,
  ): Promise<void> {
    try {
      await this.prisma.$transaction([
        this.prisma.user.create({
          data: {
            id: user.id,
            name: user.name.value,
            email: user.email.value,
            passwordHash: null,
            googleSubject: user.googleSubject,
            cityId: user.city.id,
            status: 'ACTIVE',
            createdAt: user.createdAt,
          },
        }),
        this.prisma.termsAcceptance.create({
          data: toTermsAcceptanceRow(termsAcceptance),
        }),
      ]);
    } catch (error) {
      if (isUniqueConstraintViolation(error))
        throw new EmailAlreadyRegisteredException({ cause: error });
      throw error;
    }
  }
}
