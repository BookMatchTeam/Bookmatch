import { Controller, Get, Header, Req, UseGuards } from '@nestjs/common';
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
import { ListReceivedTradeLikesUseCase } from '../../application/usecases/list-received-trade-likes/list-received-trade-likes.use-case.js';
import { tradesSchemas } from './trades.schemas.js';

@ApiTags('trades')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('me/trade-likes/received')
export class ListReceivedTradeLikesController {
  constructor(private readonly useCase: ListReceivedTradeLikesUseCase) {}
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Lista quem curtiu os livros de troca do usuário' })
  @ApiResponse({ status: 200, schema: tradesSchemas.received })
  @ApiErrorResponses({ '401': ['UNAUTHENTICATED'] })
  async execute(@Req() request: SessionRequest) {
    return this.useCase.execute({ userId: request.sessionClaims!.sub });
  }
}
