import { ApplicationException } from '../../../shared/application/exceptions/application.exception.js';

export class ConversationNotFoundException extends ApplicationException {
  readonly code = 'CONVERSATION_NOT_FOUND';
  readonly kind = 'not_found';
  constructor() {
    super('Conversa não encontrada.');
  }
}

export class InvalidMessageTextException extends ApplicationException {
  readonly code = 'INVALID_MESSAGE_TEXT';
  readonly kind = 'business_rule';
  constructor() {
    super('A mensagem deve ter de 1 a 1000 caracteres.');
  }
}
