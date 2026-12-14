import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

/** Arquivo que não é JPEG, PNG ou WebP, corrompido ou grande demais (RN-04). */
export class InvalidProfilePhotoException extends ApplicationException {
  readonly code = 'INVALID_PHOTO';
  readonly kind = 'invalid_input';

  constructor(options?: ErrorOptions) {
    super(
      'Não foi possível ler a foto. Envie uma imagem JPEG, PNG ou WebP de até 40 megapixels.',
      options,
    );
  }
}
