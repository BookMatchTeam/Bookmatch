import {
  Body,
  Controller,
  Header,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';
import { SESSION_COOKIE } from '../../../auth/infra/session/session-cookies.js';
import {
  SessionGuard,
  type SessionRequest,
} from '../../../auth/infra/session/session.guard.js';
import { ApiErrorResponses } from '../../../shared/infra/http/api-error-responses.js';
import { CreateBookUseCase } from '../../application/usecases/create-book/create-book.use-case.js';
import {
  BookPhotosUploadInterceptor,
  type UploadedBookPhotos,
} from './book-photos-upload.interceptor.js';
import { toBookResponse } from './book-response.js';
import { BookResponseDto } from './dto/book.response.dto.js';
import { CreateBookRequestDto } from './dto/create-book.request.dto.js';

/** Cadastro de livro na estante (spec `docs/specs/cadastro-livro`). */
@ApiTags('books')
@Controller('books')
export class CreateBookController {
  private readonly logger = new Logger(CreateBookController.name);

  constructor(private readonly createBook: CreateBookUseCase) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Header('Cache-Control', 'no-store')
  // Os guards rodam antes dos interceptors: sem sessão, nada é lido do corpo.
  @UseGuards(SessionGuard)
  @UseInterceptors(BookPhotosUploadInterceptor)
  @ApiCookieAuth(SESSION_COOKIE)
  @ApiOperation({
    summary: 'Publica um livro na estante do usuário, com as fotos',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      allOf: [
        { $ref: getSchemaPath(CreateBookRequestDto) },
        {
          type: 'object',
          required: ['cover', 'pages'],
          properties: {
            cover: { type: 'string', format: 'binary', description: 'Capa' },
            pages: {
              type: 'string',
              format: 'binary',
              description: 'Páginas abertas',
            },
            detail: {
              type: 'string',
              format: 'binary',
              description: 'Detalhe (opcional)',
            },
          },
        },
      ],
    },
  })
  @ApiCreatedResponse({ type: BookResponseDto })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: ['UNAUTHENTICATED'],
    [HttpStatus.PAYLOAD_TOO_LARGE]: ['PHOTO_TOO_LARGE'],
    [HttpStatus.UNPROCESSABLE_ENTITY]: ['VALIDATION_ERROR', 'INVALID_PHOTO'],
  })
  async create(
    @Req() request: SessionRequest,
    @Body() body: CreateBookRequestDto,
    @UploadedFiles() files: UploadedBookPhotos | undefined,
  ): Promise<BookResponseDto> {
    // O SessionGuard só deixa a requisição chegar aqui com as claims.
    const ownerId = request.sessionClaims!.sub;
    const book = await this.createBook.execute({
      ownerId,
      title: body.title,
      author: body.author,
      condition: body.condition,
      shareTypes: body.shareTypes,
      loanDays: body.loanDays === undefined ? null : Number(body.loanDays),
      photos: {
        cover: files?.cover?.[0]?.buffer,
        pages: files?.pages?.[0]?.buffer,
        detail: files?.detail?.[0]?.buffer,
      },
    });

    // Título, autor e fotos ficam fora do log (RN-13).
    this.logger.log({
      event: 'book_created',
      bookId: book.id,
      ownerId,
      photoCount: book.photos.length,
    });

    return toBookResponse(book);
  }
}
