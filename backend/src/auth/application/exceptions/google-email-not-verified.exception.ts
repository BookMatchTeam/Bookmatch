import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

/** O Google não confirmou o e-mail da conta (RN-08). */
export class GoogleEmailNotVerifiedException extends ApplicationException {
  readonly code = 'GOOGLE_EMAIL_NOT_VERIFIED';
  readonly kind = 'forbidden';
  constructor() {
    super('O Google não confirmou o e-mail desta conta.');
  }
}
