import {
  Controller,
  Post,
  Header,
  HttpCode,
  HttpStatus,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { SESSION_COOKIE } from '../../../auth/infra/session/session-cookies.js';
import {
  SessionGuard,
  type SessionRequest,
} from '../../../auth/infra/session/session.guard.js';
import { ApiErrorResponses } from '../../../shared/infra/http/api-error-responses.js';
import { MarkProfilePromptSeenUseCase } from '../../application/usecases/mark-profile-prompt-seen/mark-profile-prompt-seen.use-case.js';

@ApiTags('profiles')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('me/profile-prompt/seen')
export class MarkProfilePromptSeenController {
  constructor(private readonly useCase: MarkProfilePromptSeenUseCase) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Registra a primeira exibição do convite para completar o perfil',
  })
  @ApiNoContentResponse()
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: ['UNAUTHENTICATED'],
    [HttpStatus.FORBIDDEN]: ['CSRF_CHECK_FAILED'],
  })
  execute(@Req() request: SessionRequest): Promise<void> {
    return this.useCase.execute({ userId: request.sessionClaims!.sub });
  }
}
