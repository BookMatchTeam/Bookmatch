import {
  Controller,
  Get,
  Header,
  HttpStatus,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { SESSION_COOKIE } from '../../../auth/infra/session/session-cookies.js';
import {
  SessionGuard,
  type SessionRequest,
} from '../../../auth/infra/session/session.guard.js';
import { ApiErrorResponses } from '../../../shared/infra/http/api-error-responses.js';
import { ListBookFeedUseCase } from '../../application/usecases/list-book-feed/list-book-feed.use-case.js';
import { toFeedBookResponse } from './book-response.js';
import { BookFeedQueryDto } from './dto/book-feed.query.dto.js';
import { BookFeedResponseDto } from './dto/book-feed.response.dto.js';

@ApiTags('books')
@Controller('books/feed')
export class ListBookFeedController {
  constructor(private readonly listBookFeed: ListBookFeedUseCase) {}

  @Get()
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiCookieAuth(SESSION_COOKIE)
  @ApiOperation({
    summary:
      'Lista, de 10 em 10, os livros disponíveis de outras pessoas da cidade do usuário',
  })
  @ApiOkResponse({ type: BookFeedResponseDto })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: ['UNAUTHENTICATED'],
    [HttpStatus.UNPROCESSABLE_ENTITY]: ['VALIDATION_ERROR'],
  })
  async list(
    @Req() request: SessionRequest,
    @Query() query: BookFeedQueryDto,
  ): Promise<BookFeedResponseDto> {
    const feed = await this.listBookFeed.execute({
      viewerId: request.sessionClaims!.sub,
      cursor: query.cursor,
    });

    return {
      items: feed.items.map(toFeedBookResponse),
      nextCursor: feed.nextCursor,
    };
  }
}
