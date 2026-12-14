import {
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { SESSION_COOKIE } from '../../../auth/infra/session/session-cookies.js';
import { SessionGuard } from '../../../auth/infra/session/session.guard.js';
import { ApiErrorResponses } from '../../../shared/infra/http/api-error-responses.js';
import { ListGenresUseCase } from '../../application/usecases/list-genres/list-genres.use-case.js';
import { GenreResponseDto } from './dto/profile.response.dto.js';

@ApiTags('profiles')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('genres')
export class ListGenresController {
  constructor(private readonly useCase: ListGenresUseCase) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Lista os gêneros em ordem alfabética' })
  @ApiOkResponse({ type: GenreResponseDto, isArray: true })
  @ApiErrorResponses({ [HttpStatus.UNAUTHORIZED]: ['UNAUTHENTICATED'] })
  execute(): Promise<GenreResponseDto[]> {
    return this.useCase.execute();
  }
}
