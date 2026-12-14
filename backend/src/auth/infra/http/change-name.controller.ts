import {
  Body,
  Controller,
  Header,
  HttpStatus,
  Logger,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { ChangeNameUseCase } from '../../application/usecases/change-name/change-name.use-case.js';
import { SessionGuard, type SessionRequest } from '../session/session.guard.js';
import { SESSION_COOKIE } from '../session/session-cookies.js';
import { ApiErrorResponses } from '../../../shared/infra/http/api-error-responses.js';
import { SessionResponseDto } from './dto/session.response.dto.js';
import { ChangeNameRequestDto } from './dto/change-name.request.dto.js';
import { toSessionResponse } from './session-response.js';

@ApiTags('auth')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('me/name')
export class ChangeNameController {
  private readonly logger = new Logger(ChangeNameController.name);

  constructor(private readonly useCase: ChangeNameUseCase) {}

  @Put()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Troca o nome da conta da sessão' })
  @ApiOkResponse({ type: SessionResponseDto })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: ['UNAUTHENTICATED'],
    [HttpStatus.FORBIDDEN]: ['CSRF_CHECK_FAILED'],
    [HttpStatus.UNPROCESSABLE_ENTITY]: ['VALIDATION_ERROR', 'INVALID_NAME'],
  })
  async execute(
    @Req() request: SessionRequest,
    @Body() body: ChangeNameRequestDto,
  ): Promise<SessionResponseDto> {
    const userId = request.sessionClaims!.sub;
    const account = await this.useCase.execute({ userId, name: body.name });
    this.logger.log({ event: 'account_name_changed', userId });

    return toSessionResponse(account);
  }
}
