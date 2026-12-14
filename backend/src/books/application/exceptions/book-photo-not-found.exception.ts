import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

/** Foto inexistente, de outro livro ou de livro removido (RN-18). */
export class BookPhotoNotFoundException extends ApplicationException {
  readonly code = 'BOOK_PHOTO_NOT_FOUND';
  readonly kind = 'not_found';

  constructor() {
    super('Foto não encontrada.');
  }
}
