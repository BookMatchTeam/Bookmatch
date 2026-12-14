import type { BookLoansView } from '../../gateways/loan-views.js';
export interface ListBookLoanRequestsGateway {
  listBookRequests(
    userId: string,
    bookId: string,
  ): Promise<BookLoansView | null>;
}
