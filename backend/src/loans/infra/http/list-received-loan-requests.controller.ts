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
import { ListReceivedLoanRequestsUseCase } from '../../application/usecases/list-received-loan-requests/list-received-loan-requests.use-case.js';
import { loansSchemas } from './loans.schemas.js';

@ApiTags('loans')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('me/loan-requests/received')
export class ListReceivedLoanRequestsController {
  constructor(private readonly useCase: ListReceivedLoanRequestsUseCase) {}
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Lista livros com pedidos recebidos e o total não visto',
  })
  @ApiResponse({ status: 200, schema: loansSchemas.received })
  @ApiErrorResponses({ '401': ['UNAUTHENTICATED'] })
  async execute(@Req() request: SessionRequest) {
    return this.useCase.execute({ userId: request.sessionClaims!.sub });
  }
}
