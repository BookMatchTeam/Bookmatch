import { RequireOriginGuard } from '../../../shared/infra/http/require-origin.guard.js';
import {
  Controller,
  Header,
  Req,
  UseGuards,
  Post,
  Param,
  ParseUUIDPipe,
  HttpCode,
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
import { ApproveLoanRequestUseCase } from '../../application/usecases/approve-loan-request/approve-loan-request.use-case.js';
import { loansSchemas } from './loans.schemas.js';

@ApiTags('loans')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('loan-requests/:requestId/approve')
export class ApproveLoanRequestController {
  constructor(private readonly useCase: ApproveLoanRequestUseCase) {}
  @Post()
  @UseGuards(RequireOriginGuard)
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Aprova um pedido e abre a conversa' })
  @ApiResponse({ status: 200, schema: loansSchemas.approved })
  @ApiErrorResponses({
    '401': ['UNAUTHENTICATED'],
    '403': ['CSRF_CHECK_FAILED'],
    '404': ['LOAN_REQUEST_NOT_FOUND'],
    '409': ['LOAN_REQUEST_NOT_PENDING', 'BOOK_NOT_AVAILABLE'],
    '422': ['VALIDATION_ERROR'],
  })
  async execute(
    @Req() request: SessionRequest,
    @Param('requestId', new ParseUUIDPipe({ errorHttpStatusCode: 422 }))
    requestId: string,
  ) {
    return this.useCase.execute({
      userId: request.sessionClaims!.sub,
      requestId: requestId,
    });
  }
}
