import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

/**
 * Dado do livro fora das regras (RN-01 a RN-06). Usa o mesmo `code` da
 * validação de formato, como define o contrato da spec `cadastro-livro`.
 */
export class InvalidBookDataException extends ApplicationException {
  readonly code = 'VALIDATION_ERROR';
  readonly kind = 'invalid_input';
}
