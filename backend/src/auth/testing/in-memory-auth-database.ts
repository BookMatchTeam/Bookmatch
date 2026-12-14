import { EmailAlreadyRegisteredException } from '../application/exceptions/email-already-registered.exception.js';
import { InvalidVerificationCodeException } from '../application/exceptions/invalid-verification-code.exception.js';
import type { TermsAcceptance } from '../application/entities/terms-acceptance.entity.js';
import { User, type UserStatus } from '../application/entities/user.entity.js';
import {
  MAX_VERIFICATION_ATTEMPTS,
  VerificationCode,
  type VerificationPurpose,
} from '../application/entities/verification-code.entity.js';
import type { City } from '../application/entities/vo/city.vo.js';
import { Email } from '../application/entities/vo/email.vo.js';
import { PersonName } from '../application/entities/vo/person-name.vo.js';
import type { CreateAccountGateway } from '../application/usecases/create-account/create-account.gateway.js';
import type { ResendVerificationCodeGateway } from '../application/usecases/resend-verification-code/resend-verification-code.gateway.js';
import type { VerifyEmailGateway } from '../application/usecases/verify-email/verify-email.gateway.js';
import type { SignInGateway } from '../application/usecases/sign-in/sign-in.gateway.js';
import type { GetSessionGateway } from '../application/usecases/get-session/get-session.gateway.js';
import type { GoogleSignInGateway } from '../application/usecases/google-sign-in/google-sign-in.gateway.js';
import type { CompleteGoogleSignUpGateway } from '../application/usecases/complete-google-sign-up/complete-google-sign-up.gateway.js';
import type {
  DeleteAccountGateway,
  DeletedAccount,
} from '../application/usecases/delete-account/delete-account.gateway.js';
import { RECIFE, SAO_PAULO } from './cities.js';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string | null;
  googleSubject?: string | null;
  profilePhotoId?: string | null;
  profilePromptSeenAt?: Date | null;
  cityId: number;
  status: UserStatus;
  createdAt: Date;
}

export interface TermsAcceptanceRecord {
  id: string;
  userId: string;
  termsVersion: string;
  acceptedAt: Date;
}

export interface VerificationCodeRecord {
  id: string;
  userId: string;
  purpose: VerificationPurpose;
  codeHash: string;
  attempts: number;
  expiresAt: Date;
  consumedAt: Date | null;
  invalidatedAt: Date | null;
  createdAt: Date;
}

/**
 * Banco em memória que implementa os gateways dos casos de uso de `auth`,
 * com as mesmas garantias dos adaptadores Prisma: e-mail único, gravações
 * atômicas e atualizações condicionais.
 */
export class InMemoryAuthDatabase
  implements
    CreateAccountGateway,
    VerifyEmailGateway,
    ResendVerificationCodeGateway,
    SignInGateway,
    GetSessionGateway,
    GoogleSignInGateway,
    CompleteGoogleSignUpGateway,
    DeleteAccountGateway
{
  readonly users: UserRecord[] = [];
  readonly termsAcceptances: TermsAcceptanceRecord[] = [];
  readonly verificationCodes: VerificationCodeRecord[] = [];
  /** Municípios existentes, como a tabela `cities`. */
  readonly cities: City[] = [SAO_PAULO, RECIFE];
  /** Livros dos usuários: só o que a exclusão da conta apaga em cascata. */
  readonly books: { id: string; ownerId: string }[] = [];

  /** Faz a próxima gravação falhar, como uma transação que não completa. */
  failNextWrite = false;

  async findCityById(id: number): Promise<City | null> {
    return this.cities.find((city) => city.id === id) ?? null;
  }

  async findUserByEmail(email: Email | string): Promise<User | null> {
    const value = typeof email === 'string' ? email : email.value;
    const record = this.users.find((user) => user.email === value);

    return record === undefined ? null : this.toUser(record);
  }

  async findUserById(id: string): Promise<User | null> {
    const record = this.users.find((user) => user.id === id);
    return record === undefined ? null : this.toUser(record);
  }

  async findUserByGoogleSubject(subject: string): Promise<User | null> {
    const record = this.users.find((user) => user.googleSubject === subject);
    return record === undefined ? null : this.toUser(record);
  }

  async linkGoogle(user: User): Promise<void> {
    this.ensureWriteSucceeds();
    if (
      this.users.some(
        (record) =>
          record.googleSubject === user.googleSubject && record.id !== user.id,
      )
    ) {
      throw new EmailAlreadyRegisteredException();
    }
    const record = this.users.find((candidate) => candidate.id === user.id);
    if (!record) throw new EmailAlreadyRegisteredException();
    record.googleSubject = user.googleSubject;
    record.status = user.status;
  }

  async createGoogleAccount(
    user: User,
    termsAcceptance: TermsAcceptance,
  ): Promise<void> {
    this.ensureWriteSucceeds();
    if (
      this.users.some(
        (record) =>
          record.email === user.email.value ||
          record.googleSubject === user.googleSubject,
      )
    ) {
      throw new EmailAlreadyRegisteredException();
    }
    this.users.push(toUserRecord(user));
    this.termsAcceptances.push({ ...termsAcceptance });
  }

  async listVerificationCodeIssueDates(
    userId: string,
    since: Date,
  ): Promise<Date[]> {
    return this.verificationCodes
      .filter(
        (code) =>
          code.userId === userId &&
          code.purpose === 'EMAIL_VERIFICATION' &&
          code.createdAt.getTime() > since.getTime(),
      )
      .map((code) => code.createdAt);
  }

  async createAccount(data: {
    user: User;
    termsAcceptance: TermsAcceptance;
    verificationCode: VerificationCode;
  }): Promise<void> {
    this.ensureWriteSucceeds();

    if (this.users.some((user) => user.email === data.user.email.value)) {
      throw new EmailAlreadyRegisteredException();
    }

    this.users.push(toUserRecord(data.user));
    this.termsAcceptances.push({ ...data.termsAcceptance });
    this.verificationCodes.push(toCodeRecord(data.verificationCode));
  }

  async redoSignUp(data: {
    user: User;
    termsAcceptance: TermsAcceptance | null;
    verificationCode: VerificationCode;
  }): Promise<void> {
    this.ensureWriteSucceeds();

    const index = this.users.findIndex(
      (user) =>
        user.id === data.user.id && user.status === 'PENDING_VERIFICATION',
    );

    if (index === -1) {
      throw new EmailAlreadyRegisteredException();
    }

    this.users[index] = toUserRecord(data.user);

    if (data.termsAcceptance !== null) {
      this.termsAcceptances.push({ ...data.termsAcceptance });
    }

    this.storeReplacingActiveCodes(data.verificationCode);
  }

  async replaceVerificationCode(
    verificationCode: VerificationCode,
  ): Promise<void> {
    this.ensureWriteSucceeds();
    this.storeReplacingActiveCodes(verificationCode);
  }

  async findActiveVerificationCode(
    userId: string,
  ): Promise<VerificationCode | null> {
    const active = this.verificationCodes
      .filter(
        (code) =>
          code.userId === userId &&
          code.purpose === 'EMAIL_VERIFICATION' &&
          code.consumedAt === null &&
          code.invalidatedAt === null,
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];

    return active === undefined
      ? null
      : VerificationCode.restore({ ...active });
  }

  async registerFailedAttempt(verificationCodeId: string): Promise<void> {
    const code = this.verificationCodes.find(
      ({ id }) => id === verificationCodeId,
    );

    if (code !== undefined && code.attempts < MAX_VERIFICATION_ATTEMPTS) {
      code.attempts += 1;
    }
  }

  async confirmEmail(data: {
    user: User;
    verificationCode: VerificationCode;
  }): Promise<void> {
    this.ensureWriteSucceeds();

    const code = this.verificationCodes.find(
      ({ id }) => id === data.verificationCode.id,
    );

    if (
      code === undefined ||
      code.consumedAt !== null ||
      code.invalidatedAt !== null ||
      code.attempts >= MAX_VERIFICATION_ATTEMPTS
    ) {
      throw new InvalidVerificationCodeException();
    }

    code.consumedAt = data.verificationCode.consumedAt;
    const user = this.users.find(({ id }) => id === data.user.id);

    if (user !== undefined) {
      user.status = data.user.status;
    }
  }

  async changeName(user: User): Promise<boolean> {
    this.ensureWriteSucceeds();
    const record = this.users.find(
      (record) => record.id === user.id && record.status === 'ACTIVE',
    );
    if (!record) return false;
    record.name = user.name.value;
    return true;
  }

  async deleteAccount(userId: string): Promise<DeletedAccount | null> {
    this.ensureWriteSucceeds();
    if (!this.users.some(({ id }) => id === userId)) return null;

    const bookIds = this.books
      .filter(({ ownerId }) => ownerId === userId)
      .map(({ id }) => id);
    removeWhere(this.users, ({ id }) => id === userId);
    removeWhere(this.termsAcceptances, (record) => record.userId === userId);
    removeWhere(this.verificationCodes, (record) => record.userId === userId);
    removeWhere(this.books, ({ ownerId }) => ownerId === userId);

    return { bookIds };
  }

  // Auxiliares para os testes

  insertUser(record: Partial<UserRecord> & Pick<UserRecord, 'id' | 'email'>) {
    const user: UserRecord = {
      name: 'Ana Souza',
      passwordHash: 'hash',
      cityId: 3550308,
      status: 'PENDING_VERIFICATION',
      createdAt: new Date('2026-11-16T09:00:00.000Z'),
      ...record,
    };
    this.users.push(user);
    this.termsAcceptances.push({
      id: `${user.id}-terms-1`,
      userId: user.id,
      termsVersion: '1',
      acceptedAt: user.createdAt,
    });

    return user;
  }

  insertVerificationCode(
    record: Partial<VerificationCodeRecord> &
      Pick<VerificationCodeRecord, 'id' | 'userId' | 'codeHash' | 'createdAt'>,
  ) {
    const code: VerificationCodeRecord = {
      purpose: 'EMAIL_VERIFICATION',
      attempts: 0,
      expiresAt: new Date(record.createdAt.getTime() + 15 * 60_000),
      consumedAt: null,
      invalidatedAt: null,
      ...record,
    };
    this.verificationCodes.push(code);

    return code;
  }

  userByEmail(email: string): UserRecord | undefined {
    return this.users.find((user) => user.email === email);
  }

  codesOf(userId: string): VerificationCodeRecord[] {
    return this.verificationCodes.filter((code) => code.userId === userId);
  }

  private storeReplacingActiveCodes(verificationCode: VerificationCode) {
    for (const code of this.verificationCodes) {
      if (
        code.userId === verificationCode.userId &&
        code.purpose === verificationCode.purpose &&
        code.consumedAt === null &&
        code.invalidatedAt === null
      ) {
        code.invalidatedAt = verificationCode.createdAt;
      }
    }

    this.verificationCodes.push(toCodeRecord(verificationCode));
  }

  private cityOf(record: UserRecord): City {
    const city = this.cities.find(({ id }) => id === record.cityId);

    if (city === undefined) {
      throw new Error(
        `Cidade ${record.cityId} não existe no banco em memória.`,
      );
    }

    return city;
  }

  private ensureWriteSucceeds(): void {
    if (this.failNextWrite) {
      this.failNextWrite = false;
      throw new Error('Falha simulada na transação');
    }
  }

  private toUser(record: UserRecord): User {
    return User.restore({
      id: record.id,
      name: PersonName.create(record.name),
      email: Email.create(record.email),
      passwordHash: record.passwordHash,
      googleSubject: record.googleSubject ?? null,
      profilePhotoId: record.profilePhotoId ?? null,
      profilePromptSeenAt: record.profilePromptSeenAt ?? null,
      city: this.cityOf(record),
      status: record.status,
      createdAt: record.createdAt,
      acceptedTermsVersions: this.termsAcceptances
        .filter((acceptance) => acceptance.userId === record.id)
        .map((acceptance) => acceptance.termsVersion),
    });
  }
}

function removeWhere<T>(items: T[], matches: (item: T) => boolean): void {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    if (matches(items[index])) items.splice(index, 1);
  }
}

function toUserRecord(user: User): UserRecord {
  return {
    id: user.id,
    name: user.name.value,
    email: user.email.value,
    passwordHash: user.passwordHash,
    ...(user.googleSubject ? { googleSubject: user.googleSubject } : {}),
    ...(user.profilePhotoId ? { profilePhotoId: user.profilePhotoId } : {}),
    cityId: user.city.id,
    status: user.status,
    createdAt: user.createdAt,
  };
}

function toCodeRecord(code: VerificationCode): VerificationCodeRecord {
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
