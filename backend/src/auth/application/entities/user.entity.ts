import { EmailAlreadyRegisteredException } from '../exceptions/email-already-registered.exception.js';
import { EmailAlreadyVerifiedException } from '../exceptions/email-already-verified.exception.js';
import { EmailNotVerifiedException } from '../exceptions/email-not-verified.exception.js';
import { GoogleAccountLinkedException } from '../exceptions/google-account-linked.exception.js';
import type { City } from './vo/city.vo.js';
import type { Email } from './vo/email.vo.js';
import type { PersonName } from './vo/person-name.vo.js';

/**
 * `PENDING_VERIFICATION` → `ACTIVE` quando o e-mail é confirmado. Não há
 * transição de volta.
 */
export type UserStatus = 'PENDING_VERIFICATION' | 'ACTIVE';

export interface UserProps {
  readonly id: string;
  readonly name: PersonName;
  readonly email: Email;
  readonly passwordHash: string | null;
  readonly googleSubject?: string | null;
  /**
   * Foto de perfil atual. Gravada pelo domínio `profiles`; o `auth` só a lê
   * para os dados da sessão (foto-perfil RN-01, RN-15).
   */
  readonly profilePhotoId?: string | null;
  readonly profilePromptSeenAt?: Date | null;
  readonly city: City;
  readonly status: UserStatus;
  readonly createdAt: Date;
  readonly acceptedTermsVersions: readonly string[];
}

interface SignUpData {
  readonly name: PersonName;
  readonly passwordHash: string;
  readonly city: City;
  readonly termsVersion: string;
}

export class User {
  private props: UserProps;

  private constructor(props: UserProps) {
    if (props.passwordHash === null && !props.googleSubject) {
      throw new Error('Uma conta precisa de senha ou vínculo Google.');
    }
    this.props = props;
  }

  /** Cria a conta pendente de verificação do e-mail (RN-07). */
  static createAccount(
    data: SignUpData & { id: string; email: Email; now: Date },
  ): User {
    return new User({
      id: data.id,
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      city: data.city,
      status: 'PENDING_VERIFICATION',
      createdAt: data.now,
      acceptedTermsVersions: [data.termsVersion],
    });
  }

  static restore(props: UserProps): User {
    return new User(props);
  }

  static createGoogleAccount(
    data: Omit<UserProps, 'status' | 'passwordHash' | 'googleSubject'> & {
      googleSubject: string;
    },
  ): User {
    return new User({ ...data, passwordHash: null, status: 'ACTIVE' });
  }

  get id(): string {
    return this.props.id;
  }

  get name(): PersonName {
    return this.props.name;
  }

  get email(): Email {
    return this.props.email;
  }

  get passwordHash(): string | null {
    return this.props.passwordHash;
  }

  get googleSubject(): string | null {
    return this.props.googleSubject ?? null;
  }

  get profilePhotoId(): string | null {
    return this.props.profilePhotoId ?? null;
  }

  get profilePromptPending(): boolean {
    return this.props.profilePromptSeenAt == null;
  }

  changeName(name: PersonName): void {
    this.props = { ...this.props, name };
  }

  get city(): City {
    return this.props.city;
  }

  get status(): UserStatus {
    return this.props.status;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  hasAcceptedTerms(version: string): boolean {
    return this.props.acceptedTermsVersions.includes(version);
  }

  /**
   * Refaz o cadastro de uma conta que ainda não confirmou o e-mail (RN-09).
   * Uma conta ativa não pode ser cadastrada de novo (RN-08).
   */
  redoSignUp(data: SignUpData): void {
    if (this.props.status === 'ACTIVE') {
      throw new EmailAlreadyRegisteredException();
    }

    this.props = {
      ...this.props,
      name: data.name,
      passwordHash: data.passwordHash,
      city: data.city,
      acceptedTermsVersions: this.hasAcceptedTerms(data.termsVersion)
        ? this.props.acceptedTermsVersions
        : [...this.props.acceptedTermsVersions, data.termsVersion],
    };
  }

  /**
   * Só uma conta que confirmou o e-mail pode ter sessão (login RN-05 e
   * RN-14).
   */
  canSignIn(): boolean {
    return this.props.status === 'ACTIVE';
  }

  /**
   * Garante que a conta pode entrar. Chamado só depois que a senha confere,
   * para não revelar o status a quem não sabe a senha (login RN-05).
   */
  signIn(): void {
    if (!this.canSignIn()) {
      throw new EmailNotVerifiedException();
    }
  }

  /** Ativa a conta depois da confirmação do e-mail (RN-18). */
  verifyEmail(): void {
    if (this.props.status === 'ACTIVE') {
      throw new EmailAlreadyVerifiedException();
    }

    this.props = { ...this.props, status: 'ACTIVE' };
  }

  linkGoogle(subject: string): void {
    if (
      this.props.googleSubject !== null &&
      this.props.googleSubject !== undefined &&
      this.props.googleSubject !== subject
    ) {
      throw new GoogleAccountLinkedException();
    }
    this.props = { ...this.props, googleSubject: subject, status: 'ACTIVE' };
  }
}
