import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

/**
 * Id fora do formato, usuário inexistente, foto que não é a atual ou arquivo
 * ausente (RN-17).
 */
export class ProfilePhotoNotFoundException extends ApplicationException {
  readonly code = 'PROFILE_PHOTO_NOT_FOUND';
  readonly kind = 'not_found';

  constructor() {
    super('Foto não encontrada.');
  }
}
