import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

/** Arquivo de foto com mais de 10 MB (RN-07). */
export class PhotoTooLargeException extends ApplicationException {
  readonly code = 'PHOTO_TOO_LARGE';
  readonly kind = 'too_large';

  constructor() {
    super('Cada foto pode ter no máximo 10 MB.');
  }
}
