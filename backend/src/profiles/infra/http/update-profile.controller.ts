import {
  Body,
  Controller,
  Put,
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
import { UpdateProfileUseCase } from '../../application/usecases/update-profile/update-profile.use-case.js';
import { ProfileResponseDto } from './dto/profile.response.dto.js';
import { ProfileRequestDto } from './dto/profile.request.dto.js';

@ApiTags('profiles')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('me/profile')
export class UpdateProfileController {
  constructor(private readonly useCase: UpdateProfileUseCase) {}

  @Put()
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Substitui Sobre mim e gêneros da conta' })
  @ApiOkResponse({ type: ProfileResponseDto })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: ['UNAUTHENTICATED'],
    [HttpStatus.FORBIDDEN]: ['CSRF_CHECK_FAILED'],
    [HttpStatus.UNPROCESSABLE_ENTITY]: ['VALIDATION_ERROR', 'GENRE_NOT_FOUND'],
  })
  execute(
    @Req() request: SessionRequest,
    @Body() body: ProfileRequestDto,
  ): Promise<ProfileResponseDto> {
    return this.useCase.execute({
      userId: request.sessionClaims!.sub,
      bio: body.bio,
      genreIds: body.genreIds,
    });
  }
}
