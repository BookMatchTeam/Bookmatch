import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { ServerResponse } from 'node:http';
import { UnauthenticatedException } from '../../application/exceptions/unauthenticated.exception.js';
import { GetSessionUseCase } from '../../application/usecases/get-session/get-session.use-case.js';
import { SignInUseCase } from '../../application/usecases/sign-in/sign-in.use-case.js';
import { GoogleOAuthService } from '../google/google-oauth.service.js';
import { SESSION_COOKIE, SessionCookies } from '../session/session-cookies.js';
import { SessionTokenService } from '../session/session-token.service.js';
import { SessionGuard, type SessionRequest } from '../session/session.guard.js';
import { ApiErrorResponses } from '../../../shared/infra/http/api-error-responses.js';
import { SessionResponseDto } from './dto/session.response.dto.js';
import { SignInRequestDto } from './dto/sign-in.request.dto.js';
import { toSessionResponse } from './session-response.js';

/** Login, consulta da sessão e logout (spec `docs/specs/login`). */
@ApiTags('auth')
@Controller('auth')
export class SessionController {
  constructor(
    private readonly signIn: SignInUseCase,
    private readonly getSession: GetSessionUseCase,
    private readonly tokens: SessionTokenService,
    private readonly cookies: SessionCookies,
    private readonly oauth: GoogleOAuthService,
  ) {}

  @Post('sign-in')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Entra com e-mail e senha e grava o cookie de sessão',
  })
  @ApiOkResponse({ type: SessionResponseDto })
  @ApiErrorResponses({
    [HttpStatus.UNPROCESSABLE_ENTITY]: ['VALIDATION_ERROR'],
    [HttpStatus.UNAUTHORIZED]: ['INVALID_CREDENTIALS'],
    [HttpStatus.FORBIDDEN]: ['EMAIL_NOT_VERIFIED'],
  })
  async signInWithPassword(
    @Body() body: SignInRequestDto,
    @Res({ passthrough: true }) response: ServerResponse,
  ): Promise<SessionResponseDto> {
    const account = await this.signIn.execute({
      email: body.email,
      password: body.password,
    });

    response.setHeader(
      'Set-Cookie',
      this.cookies.issue(await this.tokens.issue(account.id)),
    );
    return toSessionResponse(account);
  }

  @Get('session')
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiCookieAuth(SESSION_COOKIE)
  @ApiOperation({
    summary:
      'Devolve a conta da sessão e renova o cookie depois de metade da validade',
  })
  @ApiOkResponse({ type: SessionResponseDto })
  @ApiErrorResponses({ [HttpStatus.UNAUTHORIZED]: ['UNAUTHENTICATED'] })
  async currentSession(
    @Req() request: SessionRequest,
    @Res({ passthrough: true }) response: ServerResponse,
  ): Promise<SessionResponseDto> {
    // O SessionGuard só deixa a requisição chegar aqui com as claims.
    const claims = request.sessionClaims!;

    try {
      const account = await this.getSession.execute({ userId: claims.sub });

      if (this.tokens.shouldRenew(claims)) {
        response.setHeader(
          'Set-Cookie',
          this.cookies.issue(await this.tokens.issue(account.id)),
        );
      }

      return toSessionResponse(account);
    } catch (error) {
      if (error instanceof UnauthenticatedException) {
        // A sessão é de uma conta que não pode mais entrar (RN-14, RN-17).
        response.setHeader('Set-Cookie', this.cookies.clear());
      }

      throw error;
    }
  }

  @Post('sign-out')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary:
      'Apaga o cookie de sessão e o do cadastro pelo Google, com ou sem sessão válida',
  })
  @ApiNoContentResponse({ description: 'Cookies apagados' })
  signOut(@Res({ passthrough: true }) response: ServerResponse): void {
    // "Sair da conta" no pop-up de cadastro pelo Google também usa esta rota.
    response.setHeader('Set-Cookie', [
      this.cookies.clear(),
      this.oauth.clearSignUp(),
    ]);
  }
}
