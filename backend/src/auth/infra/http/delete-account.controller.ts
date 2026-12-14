import {
  Controller,
  Delete,
  Header,
  HttpCode,
  HttpStatus,
  Logger,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { ServerResponse } from 'node:http';

import { UnauthenticatedException } from '../../application/exceptions/unauthenticated.exception.js';
import { DeleteAccountUseCase } from '../../application/usecases/delete-account/delete-account.use-case.js';
import { ApiErrorResponses } from '../../../shared/infra/http/api-error-responses.js';
import { GoogleOAuthService } from '../google/google-oauth.service.js';
import { SESSION_COOKIE, SessionCookies } from '../session/session-cookies.js';
import { SessionGuard, type SessionRequest } from '../session/session.guard.js';

/** Exclusão permanente da conta da sessão (spec `docs/specs/excluir-conta`). */
@ApiTags('auth')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('me')
export class DeleteAccountController {
  private readonly logger = new Logger(DeleteAccountController.name);

  constructor(
    private readonly useCase: DeleteAccountUseCase,
    private readonly cookies: SessionCookies,
    private readonly oauth: GoogleOAuthService,
  ) {}

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary:
      'Exclui a conta da sessão com livros, fotos e gêneros, e apaga os cookies',
  })
  @ApiNoContentResponse({ description: 'Conta excluída e cookies apagados' })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: ['UNAUTHENTICATED'],
    [HttpStatus.FORBIDDEN]: ['CSRF_CHECK_FAILED'],
  })
  async execute(
    @Req() request: SessionRequest,
    @Res({ passthrough: true }) response: ServerResponse,
  ): Promise<void> {
    const userId = request.sessionClaims!.sub;

    try {
      await this.useCase.execute({ userId });
    } catch (error) {
      if (error instanceof UnauthenticatedException) {
        // A conta já não existe: a sessão não vale mais (RN-07).
        response.setHeader('Set-Cookie', this.cookies.clear());
      }

      throw error;
    }

    this.logger.log({ event: 'account_deleted', userId });
    response.setHeader('Set-Cookie', [
      this.cookies.clear(),
      this.oauth.clearSignUp(),
    ]);
  }
}
