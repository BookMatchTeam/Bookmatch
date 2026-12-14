import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiFoundResponse,
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiUnauthorizedResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';
import { GoogleAccountLinkedException } from '../../application/exceptions/google-account-linked.exception.js';
import { GoogleEmailNotVerifiedException } from '../../application/exceptions/google-email-not-verified.exception.js';
import { CompleteGoogleSignUpUseCase } from '../../application/usecases/complete-google-sign-up/complete-google-sign-up.use-case.js';
import { GoogleSignInUseCase } from '../../application/usecases/google-sign-in/google-sign-in.use-case.js';
import { GoogleOAuthFailure } from '../google/google-oauth.failure.js';
import { GoogleOAuthService } from '../google/google-oauth.service.js';
import { SessionCookies } from '../session/session-cookies.js';
import { SessionTokenService } from '../session/session-token.service.js';
import {
  GoogleSignUpRequestDto,
  GoogleSignUpStateResponseDto,
} from './dto/google-sign-up.request.dto.js';
import { ApiErrorResponses } from '../../../shared/infra/http/api-error-responses.js';
import { SessionResponseDto } from './dto/session.response.dto.js';
import { toSessionResponse } from './session-response.js';

@ApiTags('auth')
@Controller('auth/google')
export class GoogleAuthController {
  private readonly logger = new Logger(GoogleAuthController.name);

  constructor(
    private readonly oauth: GoogleOAuthService,
    private readonly googleSignIn: GoogleSignInUseCase,
    private readonly completeSignUp: CompleteGoogleSignUpUseCase,
    private readonly tokens: SessionTokenService,
    private readonly sessions: SessionCookies,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Inicia OAuth Google por navegação do navegador' })
  @ApiQuery({
    name: 'from',
    required: false,
    description: 'Caminho interno para voltar depois da entrada',
  })
  @ApiFoundResponse({ description: 'Redireciona ao Google' })
  async begin(
    @Query('from') from: string | undefined,
    @Res() response: ServerResponse,
  ): Promise<void> {
    const result = await this.oauth.begin(from);
    response.setHeader('Set-Cookie', result.cookie);
    response.writeHead(302, { Location: result.location }).end();
  }

  @Get('callback')
  @ApiOperation({ summary: 'Retorno OAuth Google por navegação do navegador' })
  @ApiFoundResponse({ description: 'Redireciona ao frontend' })
  async callback(
    @Query() query: { code?: unknown; state?: unknown; error?: unknown },
    @Req() request: IncomingMessage,
    @Res() response: ServerResponse,
  ): Promise<void> {
    const cookies: string[] = [this.oauth.clearOAuth()];
    let path: string;
    try {
      path = await this.resolveCallback(query, request, cookies);
    } catch (error) {
      path = this.failurePath(error);
    }
    response.setHeader('Set-Cookie', cookies);
    response
      .writeHead(302, { Location: `${this.oauth.frontendUrl}${path}` })
      .end();
  }

  /** Conclui o retorno do Google e devolve o caminho do frontend. */
  private async resolveCallback(
    query: { code?: unknown; state?: unknown; error?: unknown },
    request: IncomingMessage,
    cookies: string[],
  ): Promise<string> {
    const oauth = await this.oauth.readOAuth(
      request.headers.cookie,
      query.state,
    );
    if (!oauth) return this.failed('invalid_state');
    if (query.error === 'access_denied') return '/entrar?google=cancelado';
    if (query.error !== undefined)
      return this.failed('google_error', {
        googleError: safeCode(query.error),
      });
    if (typeof query.code !== 'string' || !query.code)
      return this.failed('missing_code');

    const identity = await this.oauth.exchange(query.code, oauth.verifier);
    const result = await this.googleSignIn.execute({
      subject: identity.subject,
      email: identity.email,
      emailVerified: identity.verified,
      name: identity.name,
    });
    if (result.kind === 'account') {
      cookies.push(
        this.sessions.issue(await this.tokens.issue(result.account.id)),
      );
      return oauth.from;
    }
    cookies.push(
      await this.oauth.issueSignUp({
        subject: result.subject,
        email: result.email,
        name: result.name,
        from: oauth.from,
      }),
    );
    // O frontend mostra o pop-up obrigatório de cadastro no próprio destino.
    return oauth.from;
  }

  /**
   * Traduz a falha para o motivo de `/entrar?google=` (RN-18). O log nunca
   * leva tokens, o código, o e-mail nem o secret (RN-07).
   */
  private failurePath(error: unknown): string {
    if (error instanceof GoogleEmailNotVerifiedException)
      return '/entrar?google=email-nao-verificado';
    if (error instanceof GoogleAccountLinkedException)
      return '/entrar?google=conta-vinculada';
    if (error instanceof GoogleOAuthFailure) {
      this.logger.error({
        event: 'google_sign_in_failed',
        reason: error.reason,
        ...error.details,
      });
      return '/entrar?google=falhou';
    }
    if (error instanceof ApplicationException)
      return this.failed(error.code.toLowerCase());
    this.logger.error(
      { event: 'google_sign_in_failed', reason: 'unexpected' },
      error instanceof Error ? error.stack : String(error),
    );
    return '/entrar?google=falhou';
  }

  private failed(reason: string, details: Record<string, string> = {}): string {
    this.logger.warn({ event: 'google_sign_in_failed', reason, ...details });
    return '/entrar?google=falhou';
  }

  @Get('sign-up')
  @Header('Cache-Control', 'no-store')
  @ApiCookieAuth('bookmatch_google_signup')
  @ApiOperation({ summary: 'Lê os dados do cadastro iniciado pelo Google' })
  @ApiOkResponse({ type: GoogleSignUpStateResponseDto })
  @ApiUnauthorizedResponse({ description: 'GOOGLE_SIGN_UP_EXPIRED' })
  async signUpState(
    @Req() request: IncomingMessage,
  ): Promise<{ email: string; name: string; from: string }> {
    const { email, name, from } = await this.oauth.readSignUp(
      request.headers.cookie,
    );
    return { email, name, from };
  }

  @Post('sign-up')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiCookieAuth('bookmatch_google_signup')
  @ApiOperation({ summary: 'Conclui o cadastro pelo Google e abre a sessão' })
  @ApiOkResponse({ type: SessionResponseDto })
  @ApiErrorResponses({
    [HttpStatus.UNPROCESSABLE_ENTITY]: [
      'VALIDATION_ERROR',
      'INVALID_NAME',
      'INVALID_CITY',
      'TERMS_NOT_ACCEPTED',
    ],
    [HttpStatus.UNAUTHORIZED]: ['GOOGLE_SIGN_UP_EXPIRED'],
    [HttpStatus.CONFLICT]: ['EMAIL_ALREADY_REGISTERED'],
  })
  async complete(
    @Body() body: GoogleSignUpRequestDto,
    @Req() request: IncomingMessage,
    @Res({ passthrough: true }) response: ServerResponse,
  ): Promise<SessionResponseDto> {
    const state = await this.oauth.readSignUp(request.headers.cookie);
    const account = await this.completeSignUp.execute({
      subject: state.subject,
      email: state.email,
      name: body.name,
      cityId: body.cityId,
      acceptedTerms: body.acceptedTerms,
    });
    response.setHeader('Set-Cookie', [
      this.oauth.clearSignUp(),
      this.sessions.issue(await this.tokens.issue(account.id)),
    ]);
    return toSessionResponse(account);
  }
}

/** Só códigos curtos como `server_error` vão para o log. */
function safeCode(value: unknown): string {
  return typeof value === 'string' && /^[a-z_]{1,64}$/.test(value)
    ? value
    : 'invalid';
}
