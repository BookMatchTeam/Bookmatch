import {
  Controller,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  SessionGuard,
  type SessionRequest,
} from '../../../auth/infra/session/session.guard.js';
import { SESSION_COOKIE } from '../../../auth/infra/session/session-cookies.js';
import { ApiErrorResponses } from '../../../shared/infra/http/api-error-responses.js';
import { RequireOriginGuard } from '../../../shared/infra/http/require-origin.guard.js';
import { DismissTradeLikeUseCase } from '../../application/usecases/dismiss-trade-like/dismiss-trade-like.use-case.js';

@ApiTags('trades')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('trade-likes/:likeId/dismiss')
export class DismissTradeLikeController {
  constructor(private readonly useCase: DismissTradeLikeUseCase) {}
  @Post()
  @UseGuards(RequireOriginGuard)
  @HttpCode(204)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Dispensa uma curtida de troca recebida' })
  @ApiErrorResponses({
    '401': ['UNAUTHENTICATED'],
    '403': ['CSRF_CHECK_FAILED'],
    '404': ['TRADE_LIKE_NOT_FOUND'],
    '422': ['VALIDATION_ERROR'],
  })
  async execute(
    @Req() request: SessionRequest,
    @Param('likeId', new ParseUUIDPipe({ errorHttpStatusCode: 422 }))
    likeId: string,
  ): Promise<void> {
    await this.useCase.execute({
      userId: request.sessionClaims!.sub,
      likeId,
    });
  }
}
