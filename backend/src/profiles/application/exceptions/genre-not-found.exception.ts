import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

export class GenreNotFoundException extends ApplicationException {
  readonly code = 'GENRE_NOT_FOUND';

  readonly kind = 'invalid_input';

  constructor() {
    super('Um dos gêneros escolhidos não existe.');
  }
}
