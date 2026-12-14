import { Module } from '@nestjs/common';

import type { Clock } from '../shared/application/clock.js';
import type { CompleteGoogleSignUpGateway } from './application/usecases/complete-google-sign-up/complete-google-sign-up.gateway.js';
import type { GoogleSignInGateway } from './application/usecases/google-sign-in/google-sign-in.gateway.js';
import { GoogleSignInUseCase } from './application/usecases/google-sign-in/google-sign-in.use-case.js';
import { CompleteGoogleSignUpUseCase } from './application/usecases/complete-google-sign-up/complete-google-sign-up.use-case.js';
import { GoogleAuthController } from './infra/http/google-auth.controller.js';
import { GoogleOAuthService } from './infra/google/google-oauth.service.js';
import { PrismaGoogleAccountGateway } from './infra/persistence/prisma/prisma-google-account.gateway.js';
import type { IdGenerator } from '../shared/application/id-generator.js';
import { CLOCK, ID_GENERATOR } from '../shared/infra/shared.module.js';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { EmailModule } from '../email/email.module.js';
import { EmailService } from '../email/email.service.js';
import { ObjectStorageService } from '../storage/object-storage.service.js';
import { StorageModule } from '../storage/storage.module.js';
import type { AccountFilesStorage } from './application/usecases/delete-account/account-files-storage.gateway.js';
import type { DeleteAccountGateway } from './application/usecases/delete-account/delete-account.gateway.js';
import { DeleteAccountUseCase } from './application/usecases/delete-account/delete-account.use-case.js';
import type { VerificationCodeGenerator } from './application/gateways/verification-code-generator.gateway.js';
import type { VerificationCodeHasher } from './application/gateways/verification-code-hasher.gateway.js';
import type { VerificationCodeMailer } from './application/gateways/verification-code-mailer.gateway.js';
import { ChangeNameUseCase } from './application/usecases/change-name/change-name.use-case.js';
import type { ChangeNameGateway } from './application/usecases/change-name/change-name.gateway.js';
import type { CreateAccountGateway } from './application/usecases/create-account/create-account.gateway.js';
import { CreateAccountUseCase } from './application/usecases/create-account/create-account.use-case.js';
import type { PasswordHasher } from './application/usecases/create-account/password-hasher.gateway.js';
import type { GetSessionGateway } from './application/usecases/get-session/get-session.gateway.js';
import { GetSessionUseCase } from './application/usecases/get-session/get-session.use-case.js';
import type { ResendVerificationCodeGateway } from './application/usecases/resend-verification-code/resend-verification-code.gateway.js';
import { ResendVerificationCodeUseCase } from './application/usecases/resend-verification-code/resend-verification-code.use-case.js';
import type { PasswordVerifier } from './application/usecases/sign-in/password-verifier.gateway.js';
import type { SignInGateway } from './application/usecases/sign-in/sign-in.gateway.js';
import { SignInUseCase } from './application/usecases/sign-in/sign-in.use-case.js';
import type { VerifyEmailGateway } from './application/usecases/verify-email/verify-email.gateway.js';
import { VerifyEmailUseCase } from './application/usecases/verify-email/verify-email.use-case.js';
import {
  ACCOUNT_FILES_STORAGE,
  CHANGE_NAME_GATEWAY,
  DELETE_ACCOUNT_GATEWAY,
  CREATE_ACCOUNT_GATEWAY,
  GET_SESSION_GATEWAY,
  COMPLETE_GOOGLE_SIGN_UP_GATEWAY,
  GOOGLE_SIGN_IN_GATEWAY,
  PASSWORD_HASHER,
  RESEND_VERIFICATION_CODE_GATEWAY,
  SIGN_IN_GATEWAY,
  VERIFICATION_CODE_GENERATOR,
  VERIFICATION_CODE_HASHER,
  VERIFICATION_CODE_MAILER,
  VERIFY_EMAIL_GATEWAY,
} from './infra/auth.tokens.js';
import {
  Argon2PasswordHasher,
  createDummyPasswordHash,
} from './infra/crypto/argon2-password-hasher.js';
import { HmacVerificationCodeHasher } from './infra/crypto/hmac-verification-code-hasher.js';
import { RandomVerificationCodeGenerator } from './infra/crypto/random-verification-code-generator.js';
import { ChangeNameController } from './infra/http/change-name.controller.js';
import { CreateAccountController } from './infra/http/create-account.controller.js';
import { DeleteAccountController } from './infra/http/delete-account.controller.js';
import { ResendVerificationCodeController } from './infra/http/resend-verification-code.controller.js';
import { SessionController } from './infra/http/session.controller.js';
import { VerifyEmailController } from './infra/http/verify-email.controller.js';
import { VerificationCodeEmailMailer } from './infra/mail/verification-code-email-mailer.js';
import { PrismaCreateAccountGateway } from './infra/persistence/prisma/prisma-create-account.gateway.js';
import { PrismaDeleteAccountGateway } from './infra/persistence/prisma/prisma-delete-account.gateway.js';
import { PrismaResendVerificationCodeGateway } from './infra/persistence/prisma/prisma-resend-verification-code.gateway.js';
import { PrismaSessionGateway } from './infra/persistence/prisma/prisma-session.gateway.js';
import { PrismaVerifyEmailGateway } from './infra/persistence/prisma/prisma-verify-email.gateway.js';
import { SessionCookies } from './infra/session/session-cookies.js';
import { SessionTokenService } from './infra/session/session-token.service.js';
import { SessionGuard } from './infra/session/session.guard.js';
import { GarageAccountFilesStorage } from './infra/storage/garage-account-files-storage.js';

@Module({
  imports: [EmailModule, StorageModule],
  controllers: [
    ChangeNameController,
    DeleteAccountController,
    CreateAccountController,
    VerifyEmailController,
    ResendVerificationCodeController,
    SessionController,
    GoogleAuthController,
  ],
  providers: [
    { provide: CHANGE_NAME_GATEWAY, useClass: PrismaSessionGateway },
    {
      provide: ChangeNameUseCase,
      useFactory: (gateway: ChangeNameGateway) =>
        new ChangeNameUseCase(gateway),
      inject: [CHANGE_NAME_GATEWAY],
    },
    { provide: DELETE_ACCOUNT_GATEWAY, useClass: PrismaDeleteAccountGateway },
    {
      provide: ACCOUNT_FILES_STORAGE,
      useFactory: (objects: ObjectStorageService) =>
        new GarageAccountFilesStorage(objects),
      inject: [ObjectStorageService],
    },
    {
      provide: DeleteAccountUseCase,
      useFactory: (gateway: DeleteAccountGateway, files: AccountFilesStorage) =>
        new DeleteAccountUseCase(gateway, files),
      inject: [DELETE_ACCOUNT_GATEWAY, ACCOUNT_FILES_STORAGE],
    },
    { provide: CREATE_ACCOUNT_GATEWAY, useClass: PrismaCreateAccountGateway },
    { provide: VERIFY_EMAIL_GATEWAY, useClass: PrismaVerifyEmailGateway },
    {
      provide: RESEND_VERIFICATION_CODE_GATEWAY,
      useClass: PrismaResendVerificationCodeGateway,
    },
    { provide: PASSWORD_HASHER, useClass: Argon2PasswordHasher },
    {
      provide: VERIFICATION_CODE_GENERATOR,
      useClass: RandomVerificationCodeGenerator,
    },
    {
      provide: VERIFICATION_CODE_HASHER,
      useFactory: (config: AppConfig) =>
        new HmacVerificationCodeHasher(config.verificationCode.secret),
      inject: [APP_CONFIG],
    },
    {
      provide: VERIFICATION_CODE_MAILER,
      useFactory: (emailService: EmailService) =>
        new VerificationCodeEmailMailer(emailService),
      inject: [EmailService],
    },
    {
      provide: CreateAccountUseCase,
      useFactory: (
        gateway: CreateAccountGateway,
        passwordHasher: PasswordHasher,
        codeGenerator: VerificationCodeGenerator,
        codeHasher: VerificationCodeHasher,
        mailer: VerificationCodeMailer,
        idGenerator: IdGenerator,
        clock: Clock,
        config: AppConfig,
      ) =>
        new CreateAccountUseCase({
          gateway,
          passwordHasher,
          codeGenerator,
          codeHasher,
          mailer,
          idGenerator,
          clock,
          termsVersion: config.terms.version,
        }),
      inject: [
        CREATE_ACCOUNT_GATEWAY,
        PASSWORD_HASHER,
        VERIFICATION_CODE_GENERATOR,
        VERIFICATION_CODE_HASHER,
        VERIFICATION_CODE_MAILER,
        ID_GENERATOR,
        CLOCK,
        APP_CONFIG,
      ],
    },
    {
      provide: VerifyEmailUseCase,
      useFactory: (
        gateway: VerifyEmailGateway,
        codeHasher: VerificationCodeHasher,
        clock: Clock,
      ) => new VerifyEmailUseCase({ gateway, codeHasher, clock }),
      inject: [VERIFY_EMAIL_GATEWAY, VERIFICATION_CODE_HASHER, CLOCK],
    },
    {
      provide: ResendVerificationCodeUseCase,
      useFactory: (
        gateway: ResendVerificationCodeGateway,
        codeGenerator: VerificationCodeGenerator,
        codeHasher: VerificationCodeHasher,
        mailer: VerificationCodeMailer,
        idGenerator: IdGenerator,
        clock: Clock,
      ) =>
        new ResendVerificationCodeUseCase({
          gateway,
          codeGenerator,
          codeHasher,
          mailer,
          idGenerator,
          clock,
        }),
      inject: [
        RESEND_VERIFICATION_CODE_GATEWAY,
        VERIFICATION_CODE_GENERATOR,
        VERIFICATION_CODE_HASHER,
        VERIFICATION_CODE_MAILER,
        ID_GENERATOR,
        CLOCK,
      ],
    },
    { provide: SIGN_IN_GATEWAY, useClass: PrismaSessionGateway },
    { provide: GOOGLE_SIGN_IN_GATEWAY, useClass: PrismaGoogleAccountGateway },
    {
      provide: COMPLETE_GOOGLE_SIGN_UP_GATEWAY,
      useClass: PrismaGoogleAccountGateway,
    },
    {
      provide: GoogleSignInUseCase,
      useFactory: (gateway: GoogleSignInGateway) =>
        new GoogleSignInUseCase(gateway),
      inject: [GOOGLE_SIGN_IN_GATEWAY],
    },
    {
      provide: CompleteGoogleSignUpUseCase,
      useFactory: (
        gateway: CompleteGoogleSignUpGateway,
        clock: Clock,
        idGenerator: IdGenerator,
        config: AppConfig,
      ) =>
        new CompleteGoogleSignUpUseCase({
          gateway,
          clock,
          idGenerator,
          termsVersion: config.terms.version,
        }),
      inject: [
        COMPLETE_GOOGLE_SIGN_UP_GATEWAY,
        CLOCK,
        ID_GENERATOR,
        APP_CONFIG,
      ],
    },
    {
      provide: GoogleOAuthService,
      useFactory: (config: AppConfig, clock: Clock) =>
        new GoogleOAuthService(config, clock),
      inject: [APP_CONFIG, CLOCK],
    },
    { provide: GET_SESSION_GATEWAY, useClass: PrismaSessionGateway },
    {
      provide: SessionTokenService,
      useFactory: (config: AppConfig, clock: Clock) =>
        new SessionTokenService(config.session.secret, clock),
      inject: [APP_CONFIG, CLOCK],
    },
    {
      provide: SessionCookies,
      useFactory: (config: AppConfig) =>
        new SessionCookies(config.session.cookieSecure),
      inject: [APP_CONFIG],
    },
    SessionGuard,
    {
      provide: SignInUseCase,
      useFactory: async (
        gateway: SignInGateway,
        passwordVerifier: PasswordVerifier,
      ) =>
        new SignInUseCase({
          gateway,
          passwordVerifier,
          dummyPasswordHash: await createDummyPasswordHash(),
        }),
      inject: [SIGN_IN_GATEWAY, PASSWORD_HASHER],
    },
    {
      provide: GetSessionUseCase,
      useFactory: (gateway: GetSessionGateway) =>
        new GetSessionUseCase({ gateway }),
      inject: [GET_SESSION_GATEWAY],
    },
  ],
  // Rotas de outros domínios exigem a sessão com o mesmo guard (ADR-010).
  exports: [SessionGuard, SessionTokenService, SessionCookies],
})
export class AuthModule {}
