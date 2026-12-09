import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

export class GoogleSignUpExpiredException extends ApplicationException {
  readonly code = 'GOOGLE_SIGN_UP_EXPIRED';
  readonly kind = 'unauthenticated';
  constructor() {
    super(
      'O tempo para concluir o cadastro acabou. Entre com o Google novamente.',
    );
  }
}
