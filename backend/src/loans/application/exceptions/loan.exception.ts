import {
  ApplicationException,
  type ApplicationExceptionKind,
} from '../../../shared/application/exceptions/application.exception.js';

const failures = {
  BOOK_NOT_AVAILABLE: ['not_found', 'Este livro não está disponível.'],
  CANNOT_REQUEST_OWN_BOOK: [
    'business_rule',
    'Você não pode pedir seu próprio livro.',
  ],
  BOOK_NOT_FOR_LOAN: [
    'business_rule',
    'Este livro não está disponível para empréstimo.',
  ],
  LOAN_ALREADY_REQUESTED: ['conflict', 'Você já pediu este livro.'],
  BOOK_NOT_FOUND: ['not_found', 'Livro não encontrado.'],
  LOAN_REQUEST_NOT_FOUND: ['not_found', 'Pedido de empréstimo não encontrado.'],
  LOAN_REQUEST_NOT_PENDING: ['conflict', 'Este pedido não está mais pendente.'],
} as const;

export class LoanException extends ApplicationException {
  readonly kind: ApplicationExceptionKind;
  constructor(
    readonly code: keyof typeof failures,
    kind?: ApplicationExceptionKind,
  ) {
    super(failures[code][1]);
    this.kind = kind ?? failures[code][0];
  }
}
