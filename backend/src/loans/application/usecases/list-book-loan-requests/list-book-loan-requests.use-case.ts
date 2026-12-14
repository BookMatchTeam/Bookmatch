import type { ListBookLoanRequestsGateway } from './list-book-loan-requests.gateway.js';
import type { ListBookLoanRequestsInput } from './list-book-loan-requests.input.js';
import type { ListBookLoanRequestsOutput } from './list-book-loan-requests.output.js';
import { LoanException } from '../../exceptions/loan.exception.js';
export class ListBookLoanRequestsUseCase {
  constructor(private readonly gateway: ListBookLoanRequestsGateway) {}
  async execute(
    input: ListBookLoanRequestsInput,
  ): Promise<ListBookLoanRequestsOutput> {
    const result = await this.gateway.listBookRequests(
      input.userId,
      input.bookId,
    );
    if (!result) throw new LoanException('BOOK_NOT_FOUND');
    return result;
  }
}
