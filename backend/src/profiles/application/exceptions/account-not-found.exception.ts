import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

/**
 * A conta da sessão não existe mais (RN-13). Responde como uma sessão
 * inválida, com o mesmo `code` do `auth`.
 */
export class AccountNotFoundException extends ApplicationException {
  readonly code = 'UNAUTHENTICATED';
  readonly kind = 'unauthenticated';

  constructor() {
    super('É necessário estar autenticado.');
  }
}
