import type {
  LoanBook,
  LoanRequest,
} from '../../entities/loan-request.entity.js';
export interface RequestLoanGateway {
  hasRequested(bookId: string, userId: string): Promise<boolean>;
  findBook(bookId: string): Promise<LoanBook | null>;
  createRequest(request: LoanRequest): Promise<void>;
}
