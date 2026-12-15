import { LoanException } from '../exceptions/loan.exception.js';

/** Status do anúncio, gravado em `books.status` (contrato do ADR-012). */
export type LoanBookStatus = 'AVAILABLE' | 'PAUSED' | 'LENT';
export type LoanShareType = 'LOAN' | 'TRADE' | 'DONATION';
export type LoanRequestStatus = 'PENDING' | 'APPROVED' | 'CLOSED';

/** Livro como o domínio `loans` o lê de `books` (ADR-012). */
export interface LoanBook {
  id: string;
  ownerId: string;
  status: LoanBookStatus;
  deletedAt: Date | null;
  shareTypes: readonly LoanShareType[];
  loanDays: number | null;
}
export interface LoanRequestProps {
  id: string;
  bookId: string;
  requesterId: string;
  status: LoanRequestStatus;
  loanDays: number | null;
  seenAt: Date | null;
  approvedAt: Date | null;
  closedAt: Date | null;
  createdAt: Date;
}

export class LoanRequest {
  private constructor(private props: LoanRequestProps) {}

  static request(input: {
    id: string;
    requesterId: string;
    book: LoanBook;
    now: Date;
  }): LoanRequest {
    const { book, requesterId, id, now } = input;
    if (book.deletedAt || book.status !== 'AVAILABLE')
      throw new LoanException('BOOK_NOT_AVAILABLE');
    if (book.ownerId === requesterId)
      throw new LoanException('CANNOT_REQUEST_OWN_BOOK');
    if (!book.shareTypes.includes('LOAN'))
      throw new LoanException('BOOK_NOT_FOR_LOAN');
    return new LoanRequest({
      id,
      bookId: book.id,
      requesterId,
      status: 'PENDING',
      loanDays: null,
      seenAt: null,
      approvedAt: null,
      closedAt: null,
      createdAt: now,
    });
  }

  static restore(props: LoanRequestProps): LoanRequest {
    return new LoanRequest({ ...props });
  }

  approve(book: LoanBook, now: Date): void {
    if (this.props.status !== 'PENDING')
      throw new LoanException('LOAN_REQUEST_NOT_PENDING');
    if (book.deletedAt || book.status !== 'AVAILABLE' || book.loanDays === null)
      throw new LoanException('BOOK_NOT_AVAILABLE', 'conflict');
    this.props = {
      ...this.props,
      status: 'APPROVED',
      loanDays: book.loanDays,
      approvedAt: now,
    };
  }

  get snapshot(): LoanRequestProps {
    return { ...this.props };
  }
}
