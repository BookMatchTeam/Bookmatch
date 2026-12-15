import {
  Body,
  Controller,
  Header,
  HttpCode,
  Post,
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
import { RequireOriginGuard } from '../../../shared/infra/http/require-origin.guard.js';
import { LikeTradeBookUseCase } from '../../application/usecases/like-trade-book/like-trade-book.use-case.js';
import { LikeTradeBookRequestDto } from './dto/like-trade-book.request.dto.js';
import { tradesSchemas } from './trades.schemas.js';

@ApiTags('trades')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('trade-likes')
export class LikeTradeBookController {
  constructor(private readonly useCase: LikeTradeBookUseCase) {}
  @Post()
  @UseGuards(RequireOriginGuard)
  @HttpCode(201)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Curte um livro de troca e dá match quando a curtida é recíproca',
  })
  @ApiResponse({ status: 201, schema: tradesSchemas.liked })
  @ApiErrorResponses({
    '401': ['UNAUTHENTICATED'],
    '403': ['CSRF_CHECK_FAILED'],
    '404': ['BOOK_NOT_AVAILABLE', 'TRADE_LIKE_NOT_FOUND'],
    '409': ['TRADE_ALREADY_LIKED'],
    '422': ['VALIDATION_ERROR', 'CANNOT_LIKE_OWN_BOOK', 'BOOK_NOT_FOR_TRADE'],
  })
  async execute(
    @Req() request: SessionRequest,
    @Body() body: LikeTradeBookRequestDto,
  ) {
    return this.useCase.execute({
      userId: request.sessionClaims!.sub,
      bookId: body.bookId,
      replyToLikeId: body.replyToLikeId,
    });
  }
}
