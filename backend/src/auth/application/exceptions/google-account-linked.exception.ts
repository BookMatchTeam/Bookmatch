import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

export class GoogleAccountLinkedException extends ApplicationException {
  readonly code = 'GOOGLE_ACCOUNT_LINKED';
  readonly kind = 'conflict';
  constructor() {
    super('Este e-mail já está ligado a outra conta Google.');
  }
}
