import {
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { SESSION_COOKIE } from '../../../auth/infra/session/session-cookies.js';
import {
  SessionGuard,
  type SessionRequest,
} from '../../../auth/infra/session/session.guard.js';
import { ApiErrorResponses } from '../../../shared/infra/http/api-error-responses.js';
import { GetProfileUseCase } from '../../application/usecases/get-profile/get-profile.use-case.js';
import { ProfileResponseDto } from './dto/profile.response.dto.js';

@ApiTags('profiles')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('me/profile')
export class GetProfileController {
  constructor(private readonly useCase: GetProfileUseCase) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Consulta Sobre mim e gêneros da conta' })
  @ApiOkResponse({ type: ProfileResponseDto })
  @ApiErrorResponses({ [HttpStatus.UNAUTHORIZED]: ['UNAUTHENTICATED'] })
  execute(@Req() request: SessionRequest): Promise<ProfileResponseDto> {
    return this.useCase.execute({ userId: request.sessionClaims!.sub });
  }
}
