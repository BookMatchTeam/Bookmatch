import {
  Controller,
  Get,
  Header,
  HttpStatus,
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
import { ListMyBooksUseCase } from '../../application/usecases/list-my-books/list-my-books.use-case.js';
import { toBookResponse } from './book-response.js';
import { BookResponseDto } from './dto/book.response.dto.js';

@ApiTags('books')
@Controller('me/books')
export class ListMyBooksController {
  constructor(private readonly listMyBooks: ListMyBooksUseCase) {}

  @Get()
  @UseGuards(SessionGuard)
  @Header('Cache-Control', 'no-store')
  @ApiCookieAuth(SESSION_COOKIE)
  @ApiOperation({
    summary: 'Lista os livros do usuário, do mais novo para o mais antigo',
  })
  @ApiOkResponse({ type: [BookResponseDto] })
  @ApiErrorResponses({ [HttpStatus.UNAUTHORIZED]: ['UNAUTHENTICATED'] })
  async list(@Req() request: SessionRequest): Promise<BookResponseDto[]> {
    const books = await this.listMyBooks.execute({
      ownerId: request.sessionClaims!.sub,
    });

    return books.map(toBookResponse);
  }
}
