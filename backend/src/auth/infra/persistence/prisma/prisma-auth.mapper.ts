import {
  Prisma,
  type User as UserRow,
  type VerificationCode as VerificationCodeRow,
} from '../../../../generated/prisma/client.js';
import type { TermsAcceptance } from '../../../application/entities/terms-acceptance.entity.js';
import { User } from '../../../application/entities/user.entity.js';
import { VerificationCode } from '../../../application/entities/verification-code.entity.js';
import { City } from '../../../application/entities/vo/city.vo.js';
import { Email } from '../../../application/entities/vo/email.vo.js';
import { PersonName } from '../../../application/entities/vo/person-name.vo.js';

/** Colunas de `cities` que formam o value object `City`. */
export const citySelect = {
  id: true,
  name: true,
  state: { select: { uf: true } },
} satisfies Prisma.CitySelect;

type CityRow = { id: number; name: string; state: { uf: string } };

export function toCity(row: CityRow): City {
  return City.create({ id: row.id, name: row.name, uf: row.state.uf });
}

/**
 * Inclui o que faz parte do `User` além das colunas de `users`: as versões
 * dos termos já aceitas e a cidade.
 */
export const userRelations = {
  termsAcceptances: { select: { termsVersion: true } },
  city: { select: citySelect },
} satisfies Prisma.UserInclude;

type UserRowWithRelations = UserRow & {
  termsAcceptances: { termsVersion: string }[];
  city: CityRow;
};

export function toUser(row: UserRowWithRelations): User {
  return User.restore({
    id: row.id,
    name: PersonName.create(row.name),
    email: Email.create(row.email),
    passwordHash: row.passwordHash,
    googleSubject: row.googleSubject,
    profilePhotoId: row.profilePhotoId,
    profilePromptSeenAt: row.profilePromptSeenAt,
    city: toCity(row.city),
    status: row.status,
    createdAt: row.createdAt,
    acceptedTermsVersions: row.termsAcceptances.map(
      ({ termsVersion }) => termsVersion,
    ),
  });
}

/** Colunas do usuário que o cadastro grava ou substitui. */
export function toUserData(user: User) {
  return {
    name: user.name.value,
    passwordHash: user.passwordHash,
    cityId: user.city.id,
  } satisfies Prisma.UserUncheckedUpdateInput;
}

export function toTermsAcceptanceRow(
  acceptance: TermsAcceptance,
): Prisma.TermsAcceptanceUncheckedCreateInput {
  return {
    id: acceptance.id,
    userId: acceptance.userId,
    termsVersion: acceptance.termsVersion,
    acceptedAt: acceptance.acceptedAt,
  };
}

export function toVerificationCode(row: VerificationCodeRow): VerificationCode {
  return VerificationCode.restore({
    id: row.id,
    userId: row.userId,
    purpose: row.purpose,
    codeHash: row.codeHash,
    attempts: row.attempts,
    expiresAt: row.expiresAt,
    consumedAt: row.consumedAt,
    invalidatedAt: row.invalidatedAt,
    createdAt: row.createdAt,
  });
}

export function toVerificationCodeRow(
  code: VerificationCode,
): Prisma.VerificationCodeUncheckedCreateInput {
  return {
    id: code.id,
    userId: code.userId,
    purpose: code.purpose,
    codeHash: code.codeHash,
    attempts: code.attempts,
    expiresAt: code.expiresAt,
    consumedAt: code.consumedAt,
    invalidatedAt: code.invalidatedAt,
    createdAt: code.createdAt,
  };
}

export function isUniqueConstraintViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}
