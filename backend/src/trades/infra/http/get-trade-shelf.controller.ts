import {
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  SessionGuard,
  type SessionRequest,
} from '../../../auth/infra/session/session.guard.js';
import { SESSION_COOKIE } from '../../../auth/infra/session/session-cookies.js';
import { ApiErrorResponses } from '../../../shared/infra/http/api-error-responses.js';
import { GetTradeShelfUseCase } from '../../application/usecases/get-trade-shelf/get-trade-shelf.use-case.js';
import { tradesSchemas } from './trades.schemas.js';

@ApiTags('trades')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('me/trade-likes/:likeId/shelf')
export class GetTradeShelfController {
  constructor(private readonly useCase: GetTradeShelfUseCase) {}
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Estante de troca de quem curtiu um livro seu' })
  @ApiResponse({ status: 200, schema: tradesSchemas.shelf })
  @ApiErrorResponses({
    '401': ['UNAUTHENTICATED'],
    '404': ['TRADE_LIKE_NOT_FOUND'],
    '422': ['VALIDATION_ERROR'],
  })
  async execute(
    @Req() request: SessionRequest,
    @Param('likeId', new ParseUUIDPipe({ errorHttpStatusCode: 422 }))
    likeId: string,
  ) {
    return this.useCase.execute({
      userId: request.sessionClaims!.sub,
      likeId,
    });
  }
}
