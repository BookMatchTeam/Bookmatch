import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

/** Sessão ausente, inválida ou de conta que não pode entrar (login RN-14, RN-16). */
export class UnauthenticatedException extends ApplicationException {
  readonly code = 'UNAUTHENTICATED';
  readonly kind = 'unauthenticated';

  constructor() {
    super('É necessário estar autenticado.');
  }
}
