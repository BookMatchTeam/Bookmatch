import {
  BadRequestException,
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
  PayloadTooLargeException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-node';
import type { Observable } from 'rxjs';
import { InvalidProfilePhotoRequestException } from '../../application/exceptions/invalid-profile-photo-request.exception.js';
import { ProfilePhotoTooLargeException } from '../../application/exceptions/profile-photo-too-large.exception.js';
import { MAX_PROFILE_PHOTO_BYTES } from '../../application/usecases/change-profile-photo/change-profile-photo.use-case.js';

/** Arquivo recebido em memória pelo Multer. */
export interface UploadedProfilePhoto {
  readonly buffer: Buffer;
}

/** Único campo de arquivo aceito (RN-02). */
export const PROFILE_PHOTO_FIELD = 'photo';

const MulterInterceptor = FileInterceptor(PROFILE_PHOTO_FIELD, {
  // Sem `storage` nem `dest`, o Multer guarda o arquivo em memória.
  limits: {
    fileSize: MAX_PROFILE_PHOTO_BYTES, // RN-03
    files: 1, // RN-02
    fields: 0, // RN-02: nenhum campo de texto
  },
});

/**
 * Mensagens com que o Multer recusa uma requisição fora dos limites ou com
 * arquivo em campo desconhecido (RN-02).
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
 * Lê o `multipart/form-data` do envio da foto antes de qualquer tratamento e
 * traduz as recusas do Multer para os erros do contrato:
 * `413 PHOTO_TOO_LARGE` e `422 VALIDATION_ERROR`.
 */
@Injectable()
export class ProfilePhotoUploadInterceptor implements NestInterceptor {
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
    return new ProfilePhotoTooLargeException();
  }

  if (
    error instanceof BadRequestException &&
    LIMIT_MESSAGES.some((message) => error.message.startsWith(message))
  ) {
    return new InvalidProfilePhotoRequestException({ cause: error });
  }

  return error;
}
