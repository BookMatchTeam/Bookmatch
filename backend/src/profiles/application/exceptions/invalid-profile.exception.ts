import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

export class InvalidProfileException extends ApplicationException {
  readonly code = 'VALIDATION_ERROR';

  readonly kind = 'invalid_input';

  constructor(message: string) {
    super(message);
  }
}
