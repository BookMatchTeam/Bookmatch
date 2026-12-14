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
  Body,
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
import { MarkLoanRequestsAsSeenUseCase } from '../../application/usecases/mark-loan-requests-as-seen/mark-loan-requests-as-seen.use-case.js';

import { MarkLoanRequestsAsSeenRequestDto } from './dto/mark-loan-requests-as-seen.request.dto.js';

@ApiTags('loans')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('me/books/:bookId/loan-requests/seen')
export class MarkLoanRequestsAsSeenController {
  constructor(private readonly useCase: MarkLoanRequestsAsSeenUseCase) {}
  @Post()
  @UseGuards(RequireOriginGuard)
  @HttpCode(204)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Marca como vistos os pedidos pendentes mostrados na abertura' })
  @ApiResponse({ status: 204 })
  @ApiErrorResponses({
    '401': ['UNAUTHENTICATED'],
    '403': ['CSRF_CHECK_FAILED'],
    '404': ['BOOK_NOT_FOUND'],
    '422': ['VALIDATION_ERROR'],
  })
  async execute(
    @Req() request: SessionRequest,
    @Param('bookId', new ParseUUIDPipe({ errorHttpStatusCode: 422 }))
    bookId: string,
    @Body() body: MarkLoanRequestsAsSeenRequestDto,
  ) {
    return this.useCase.execute({
      userId: request.sessionClaims!.sub,
      bookId: bookId,
      requestIds: body.requestIds,
    });
  }
}
