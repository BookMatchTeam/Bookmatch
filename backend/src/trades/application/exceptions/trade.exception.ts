import {
  ApplicationException,
  type ApplicationExceptionKind,
} from '../../../shared/application/exceptions/application.exception.js';

const failures = {
  BOOK_NOT_AVAILABLE: ['not_found', 'Este livro não está disponível.'],
  CANNOT_LIKE_OWN_BOOK: [
    'business_rule',
    'Você não pode curtir seu próprio livro.',
  ],
  BOOK_NOT_FOR_TRADE: [
    'business_rule',
    'Este livro não está disponível para troca.',
  ],
  TRADE_ALREADY_LIKED: ['conflict', 'Você já curtiu este livro.'],
  TRADE_LIKE_NOT_FOUND: ['not_found', 'Esta curtida não está mais disponível.'],
} as const satisfies Record<string, [ApplicationExceptionKind, string]>;

export class TradeException extends ApplicationException {
  readonly kind: ApplicationExceptionKind;
  constructor(readonly code: keyof typeof failures) {
    super(failures[code][1]);
    this.kind = failures[code][0];
  }
}
