import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

/**
 * Requisição sem a foto, ou com o corpo fora do formato (RN-02). Usa o mesmo
 * `code` da validação de formato, como define o contrato da spec
 * `foto-perfil`.
 */
export class InvalidProfilePhotoRequestException extends ApplicationException {
  readonly code = 'VALIDATION_ERROR';
  readonly kind = 'invalid_input';

  constructor(options?: ErrorOptions) {
    super('Envie uma foto no campo photo, sem outros campos.', options);
  }
}
