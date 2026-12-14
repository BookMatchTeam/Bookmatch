import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

/** Arquivo de foto com mais de 10 MB (RN-03). */
export class ProfilePhotoTooLargeException extends ApplicationException {
  readonly code = 'PHOTO_TOO_LARGE';
  readonly kind = 'too_large';

  constructor() {
    super('A foto pode ter no máximo 10 MB.');
  }
}
