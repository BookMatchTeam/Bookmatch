import { Controller, Header, Req, UseGuards, Get } from '@nestjs/common';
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
import { ListSentLoanRequestsUseCase } from '../../application/usecases/list-sent-loan-requests/list-sent-loan-requests.use-case.js';
import { loansSchemas } from './loans.schemas.js';

@ApiTags('loans')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('me/loan-requests/sent')
export class ListSentLoanRequestsController {
  constructor(private readonly useCase: ListSentLoanRequestsUseCase) {}
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Lista pedidos enviados' })
  @ApiResponse({ status: 200, schema: loansSchemas.sent })
  @ApiErrorResponses({ '401': ['UNAUTHENTICATED'] })
  async execute(@Req() request: SessionRequest) {
    return this.useCase.execute({ userId: request.sessionClaims!.sub });
  }
}
