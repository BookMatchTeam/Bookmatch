import type { AppConfig } from './app-config.js';

type Environment = Readonly<Record<string, string | undefined>>;

export interface ConfigurationIssue {
  readonly variable: string;
  readonly message: string;
}

export class ConfigurationValidationError extends Error {
  constructor(readonly issues: readonly ConfigurationIssue[]) {
    super(
      `Configuração inválida:\n${issues
        .map(({ variable, message }) => `  - ${variable}: ${message}`)
        .join('\n')}`,
    );
    this.name = 'ConfigurationValidationError';
  }
}

/**
 * Le variaveis de ambiente acumulando os problemas encontrados.
 *
 * Os leitores sempre devolvem um valor do tipo esperado para manter a
 * configuracao tipada. Quando a variavel e invalida, o valor devolvido e
 * descartavel: `validateEnvironment` lanca o erro antes de expor a
 * configuracao.
 */
class EnvironmentReader {
  readonly issues: ConfigurationIssue[] = [];

  constructor(private readonly environment: Environment) {}

  private required(variable: string): string {
    const value = this.environment[variable];

    if (value === undefined || value.trim() === '') {
      this.issues.push({ variable, message: 'obrigatória' });
      return '';
    }

    return value;
  }

  string(
    variable: string,
    options: { minLength?: number; maxLength?: number } = {},
  ): string {
    const value = this.required(variable);

    if (value === '') {
      return value;
    }

    if (options.minLength !== undefined && value.length < options.minLength) {
      this.issues.push({
        variable,
        message: `deve ter pelo menos ${options.minLength} caracteres`,
      });
    } else if (
      options.maxLength !== undefined &&
      value.length > options.maxLength
    ) {
      this.issues.push({
        variable,
        message: `deve ter até ${options.maxLength} caracteres`,
      });
    }

    return value;
  }

  boolean(variable: string): boolean {
    const value = this.required(variable);

    if (value === 'true' || value === 'false') {
      return value === 'true';
    }

    if (value !== '') {
      this.issues.push({ variable, message: 'deve ser true ou false' });
    }

    return false;
  }

  /**
   * Lista de origins (`protocolo://host[:porta]`) separados por vírgula. Uma
   * barra final é aceita e removida; caminhos, query e curingas não.
   */
  origins(variable: string): readonly string[] {
    const value = this.required(variable);

    if (value === '') {
      return Object.freeze([]);
    }

    const items = value.split(',').map((item) => item.trim());
    const origins = items.map(toOrigin);

    if (origins.some((origin) => origin === null)) {
      this.issues.push({
        variable,
        message:
          'deve ser uma lista de origins separados por vírgula (ex.: https://app.exemplo.com)',
      });
      return Object.freeze([]);
    }

    return Object.freeze(origins as string[]);
  }

  port(variable: string): number {
    const value = this.required(variable);

    if (value === '') {
      return 0;
    }

    if (!/^\d+$/.test(value)) {
      this.issues.push({ variable, message: 'deve ser um número' });
      return 0;
    }

    const port = Number(value);

    if (port < 1 || port > 65_535) {
      this.issues.push({ variable, message: 'deve estar entre 1 e 65535' });
      return 0;
    }

    return port;
  }

  email(variable: string): string {
    const value = this.required(variable);

    if (value !== '' && !isEmail(value)) {
      this.issues.push({
        variable,
        message: 'deve ser um e-mail válido',
      });
    }

    return value;
  }

  /** URL `http` ou `https`. Uma barra final é removida. */
  httpUrl(variable: string): string {
    const value = this.required(variable);

    if (value === '') {
      return value;
    }

    const url = URL.canParse(value) ? new URL(value) : null;

    if (
      url === null ||
      (url.protocol !== 'http:' && url.protocol !== 'https:') ||
      url.hostname === ''
    ) {
      this.issues.push({ variable, message: 'deve ser uma URL http ou https' });
      return value;
    }

    return value.replace(/\/$/, '');
  }

  /** Valor obrigatório que precisa seguir um formato. */
  matching(variable: string, pattern: RegExp, message: string): string {
    const value = this.required(variable);

    if (value !== '' && !pattern.test(value)) {
      this.issues.push({ variable, message });
    }

    return value;
  }

  appPassword(variable: string): string {
    return this.required(variable).replaceAll(' ', '');
  }

  senderName(variable: string): string {
    const value = this.string(variable, { maxLength: 100 });

    if (value !== '' && /["\r\n]/.test(value)) {
      this.issues.push({
        variable,
        message: 'não pode conter aspas nem quebra de linha',
      });
    }

    return value;
  }
}

function toOrigin(item: string): string | null {
  if (!URL.canParse(item)) {
    return null;
  }

  const url = new URL(item);
  const isHttp = url.protocol === 'http:' || url.protocol === 'https:';

  return isHttp && item.replace(/\/$/, '') === url.origin ? url.origin : null;
}

function isEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function validateEnvironment(environment: Environment): AppConfig {
  const read = new EnvironmentReader(environment);
  const sessionSecret = read.string('SESSION_JWT_SECRET', { minLength: 32 });
  const smtpUser = read.email('SMTP_USER');
  const smtpPassword = read.appPassword('SMTP_PASSWORD');
  const fromName = read.senderName('EMAIL_FROM_NAME');
  const fromAddress = read.email('EMAIL_FROM_ADDRESS');
  const googleClientId = read.string('GOOGLE_CLIENT_ID');
  const googleClientSecret = read.string('GOOGLE_CLIENT_SECRET');
  const googleRedirectUri = read.string('GOOGLE_REDIRECT_URI');
  const frontendUrl = read.string('FRONTEND_URL');

  if (
    googleClientId &&
    !googleClientId.endsWith('.apps.googleusercontent.com')
  ) {
    read.issues.push({
      variable: 'GOOGLE_CLIENT_ID',
      message: 'deve terminar com .apps.googleusercontent.com',
    });
  }
  const redirectUrl = URL.canParse(googleRedirectUri)
    ? new URL(googleRedirectUri)
    : null;
  if (
    googleRedirectUri &&
    (!redirectUrl ||
      !['http:', 'https:'].includes(redirectUrl.protocol) ||
      !redirectUrl.hostname ||
      !!redirectUrl.username ||
      !!redirectUrl.password ||
      !!redirectUrl.search ||
      !!redirectUrl.hash ||
      !redirectUrl.pathname.endsWith('/api/auth/google/callback'))
  ) {
    read.issues.push({
      variable: 'GOOGLE_REDIRECT_URI',
      message:
        'deve ser uma URL HTTP(S) terminada em /api/auth/google/callback',
    });
  }
  if (frontendUrl && toOrigin(frontendUrl) !== frontendUrl) {
    read.issues.push({
      variable: 'FRONTEND_URL',
      message: 'deve ser um origin HTTP(S) sem barra final',
    });
  }

  if (
    smtpUser !== '' &&
    fromAddress !== '' &&
    smtpUser.toLowerCase() !== fromAddress.toLowerCase()
  ) {
    read.issues.push({
      variable: 'EMAIL_FROM_ADDRESS',
      message: 'deve ser igual a SMTP_USER',
    });
  }

  const config: AppConfig = {
    server: Object.freeze({
      port: read.port('PORT'),
    }),
    database: Object.freeze({
      host: read.string('DATABASE_HOST'),
      port: read.port('DATABASE_PORT'),
      user: read.string('DATABASE_USER'),
      password: read.string('DATABASE_PASSWORD'),
      name: read.string('DATABASE_NAME'),
    }),
    cors: Object.freeze({
      origins: read.origins('CORS_ORIGINS'),
    }),
    terms: Object.freeze({
      version: read.string('TERMS_VERSION', { maxLength: 20 }),
    }),
    verificationCode: Object.freeze({
      secret: read.string('VERIFICATION_CODE_SECRET', { minLength: 32 }),
    }),
    session: Object.freeze({
      secret: sessionSecret,
      cookieSecure: read.boolean('SESSION_COOKIE_SECURE'),
    }),
    google: Object.freeze({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      redirectUri: googleRedirectUri,
      frontendUrl,
    }),
    mail: Object.freeze({
      host: read.string('SMTP_HOST'),
      port: read.port('SMTP_PORT'),
      secure: read.boolean('SMTP_SECURE'),
      auth: Object.freeze({ user: smtpUser, password: smtpPassword }),
      from: `"${fromName}" <${fromAddress}>`,
    }),
    storage: Object.freeze({
      endpoint: read.httpUrl('STORAGE_ENDPOINT'),
      region: read.string('STORAGE_REGION'),
      bucket: read.string('STORAGE_BUCKET'),
      accessKeyId: read.matching(
        'STORAGE_ACCESS_KEY_ID',
        /^GK[0-9a-f]{24}$/,
        'deve ser GK seguido de 24 caracteres hexadecimais',
      ),
      secretAccessKey: read.matching(
        'STORAGE_SECRET_ACCESS_KEY',
        /^[0-9a-f]{64}$/,
        'deve ter 64 caracteres hexadecimais',
      ),
    }),
  };

  if (
    sessionSecret !== '' &&
    sessionSecret === config.verificationCode.secret
  ) {
    read.issues.push({
      variable: 'SESSION_JWT_SECRET',
      message: 'deve ser diferente de VERIFICATION_CODE_SECRET',
    });
  }
  if (environment.NODE_ENV === 'production' && !config.session.cookieSecure) {
    read.issues.push({
      variable: 'SESSION_COOKIE_SECURE',
      message: 'deve ser true em produção',
    });
  }
  if (
    frontendUrl &&
    toOrigin(frontendUrl) === frontendUrl &&
    config.cors.origins.length > 0 &&
    !config.cors.origins.includes(frontendUrl)
  ) {
    read.issues.push({
      variable: 'FRONTEND_URL',
      message: 'deve constar em CORS_ORIGINS',
    });
  }

  if (read.issues.length > 0) {
    throw new ConfigurationValidationError(read.issues);
  }

  return Object.freeze(config);
}
