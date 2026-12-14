import {
  Controller,
  Header,
  Req,
  UseGuards,
  Get,
  Param,
  ParseUUIDPipe,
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
import { ListBookLoanRequestsUseCase } from '../../application/usecases/list-book-loan-requests/list-book-loan-requests.use-case.js';
import { loansSchemas } from './loans.schemas.js';

@ApiTags('loans')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('me/books/:bookId/loan-requests')
export class ListBookLoanRequestsController {
  constructor(private readonly useCase: ListBookLoanRequestsUseCase) {}
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Lista quem pediu um livro do dono' })
  @ApiResponse({ status: 200, schema: loansSchemas.bookRequests })
  @ApiErrorResponses({
    '401': ['UNAUTHENTICATED'],
    '404': ['BOOK_NOT_FOUND'],
    '422': ['VALIDATION_ERROR'],
  })
  async execute(
    @Req() request: SessionRequest,
    @Param('bookId', new ParseUUIDPipe({ errorHttpStatusCode: 422 }))
    bookId: string,
  ) {
    return this.useCase.execute({
      userId: request.sessionClaims!.sub,
      bookId: bookId,
    });
  }
}
