import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

/** Login com a senha certa de uma conta que não confirmou o e-mail (login RN-05). */
export class EmailNotVerifiedException extends ApplicationException {
  readonly code = 'EMAIL_NOT_VERIFIED';
  readonly kind = 'forbidden';

  constructor() {
    super('Confirme seu e-mail antes de entrar.');
  }
}
