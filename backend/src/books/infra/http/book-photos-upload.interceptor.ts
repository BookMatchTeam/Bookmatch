import {
  BadRequestException,
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
  PayloadTooLargeException,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-node';
import type { Observable } from 'rxjs';
import { InvalidBookDataException } from '../../application/exceptions/invalid-book-data.exception.js';
import { PhotoTooLargeException } from '../../application/exceptions/photo-too-large.exception.js';
import { MAX_PHOTO_BYTES } from '../../application/usecases/create-book/create-book.use-case.js';

/** Arquivo recebido em memória pelo Multer. */
export interface UploadedPhoto {
  readonly buffer: Buffer;
}

export interface UploadedBookPhotos {
  readonly cover?: UploadedPhoto[];
  readonly pages?: UploadedPhoto[];
  readonly detail?: UploadedPhoto[];
}

/** Campos de arquivo aceitos, com no máximo um arquivo cada (RN-06). */
export const PHOTO_FIELDS = ['cover', 'pages', 'detail'] as const;

const MulterInterceptor = FileFieldsInterceptor(
  PHOTO_FIELDS.map((name) => ({ name, maxCount: 1 })),
  {
    // Sem `storage` nem `dest`, o Multer guarda os arquivos em memória.
    limits: {
      fileSize: MAX_PHOTO_BYTES, // RN-07
      files: 3, // RN-20
      fields: 10, // RN-20
      fieldSize: 1024, // RN-20: 1 KB por campo de texto
    },
  },
);

/**
 * Mensagens com que o Multer recusa uma requisição fora dos limites ou com
 * arquivo em campo desconhecido (RN-06, RN-20).
 */
const LIMIT_MESSAGES = [
  'Too many parts',
  'Too many files',
  'Too many fields',
  'Field name too long',
  'Field value too long',
  'Unexpected file field',
];

/**
 * Lê o `multipart/form-data` da criação de livro antes de qualquer
 * tratamento e traduz as recusas do Multer para os erros do contrato:
 * `413 PHOTO_TOO_LARGE` e `422 VALIDATION_ERROR`.
 */
@Injectable()
export class BookPhotosUploadInterceptor implements NestInterceptor {
  private readonly multer = new MulterInterceptor();

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    try {
      return await this.multer.intercept(context, next);
    } catch (error) {
      throw translate(error);
    }
  }
}

function translate(error: unknown): unknown {
  if (error instanceof PayloadTooLargeException) {
    return new PhotoTooLargeException();
  }

  if (
    error instanceof BadRequestException &&
    LIMIT_MESSAGES.some((message) => error.message.startsWith(message))
  ) {
    return new InvalidBookDataException(
      'Envie até 3 fotos, uma em cada campo cover, pages e detail, e no máximo 10 campos de texto de até 1 KB.',
      { cause: error },
    );
  }

  return error;
}
