import { RequireOriginGuard } from '../../../shared/infra/http/require-origin.guard.js';
import {
  Controller,
  Header,
  Req,
  UseGuards,
  Post,
  Body,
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
import { RequestLoanUseCase } from '../../application/usecases/request-loan/request-loan.use-case.js';
import { loansSchemas } from './loans.schemas.js';
import { RequestLoanRequestDto } from './dto/request-loan.request.dto.js';

@ApiTags('loans')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('loan-requests')
export class RequestLoanController {
  constructor(private readonly useCase: RequestLoanUseCase) {}
  @Post()
  @UseGuards(RequireOriginGuard)
  @HttpCode(201)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Pede empréstimo de um livro' })
  @ApiResponse({ status: 201, schema: loansSchemas.requested })
  @ApiErrorResponses({
    '401': ['UNAUTHENTICATED'],
    '403': ['CSRF_CHECK_FAILED'],
    '404': ['BOOK_NOT_AVAILABLE'],
    '422': ['VALIDATION_ERROR', 'CANNOT_REQUEST_OWN_BOOK', 'BOOK_NOT_FOR_LOAN'],
    '409': ['LOAN_ALREADY_REQUESTED'],
  })
  async execute(
    @Req() request: SessionRequest,
    @Body() body: RequestLoanRequestDto,
  ) {
    return this.useCase.execute({
      userId: request.sessionClaims!.sub,
      bookId: body.bookId,
    });
  }
}
