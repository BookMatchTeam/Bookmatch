import type { Clock } from '../../../../shared/application/clock.js';
import { LoanException } from '../../exceptions/loan.exception.js';
import type { MarkLoanRequestsAsSeenInput } from './mark-loan-requests-as-seen.input.js';
import type { MarkLoanRequestsAsSeenGateway } from './mark-loan-requests-as-seen.gateway.js';

export class MarkLoanRequestsAsSeenUseCase {
  constructor(
    private readonly gateway: MarkLoanRequestsAsSeenGateway,
    private readonly clock: Clock,
  ) {}

  async execute(input: MarkLoanRequestsAsSeenInput): Promise<void> {
    const marked = await this.gateway.markSeen(
      input.userId,
      input.bookId,
      [...new Set(input.requestIds)],
      this.clock.now(),
    );
    if (!marked) throw new LoanException('BOOK_NOT_FOUND');
  }
}
