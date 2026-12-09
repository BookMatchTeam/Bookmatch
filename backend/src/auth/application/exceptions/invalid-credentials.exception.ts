import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

/**
 * E-mail sem cadastro ou senha errada, com a mesma resposta nos dois casos
 * (login RN-03).
 */
export class InvalidCredentialsException extends ApplicationException {
  readonly code = 'INVALID_CREDENTIALS';
  readonly kind = 'unauthenticated';

  constructor() {
    super('E-mail ou senha inválidos.');
  }
}
