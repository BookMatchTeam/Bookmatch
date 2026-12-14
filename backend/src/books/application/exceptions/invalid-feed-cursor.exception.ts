import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

/**
 * Cursor do feed que a API não consegue ler (RN-08). Usa o `code` da validação
 * de formato, como define o contrato da spec `descoberta-por-cidade`.
 */
export class InvalidFeedCursorException extends ApplicationException {
  readonly code = 'VALIDATION_ERROR';
  readonly kind = 'invalid_input';

  constructor() {
    super('A posição do feed é inválida. Recarregue a página.');
  }
}
