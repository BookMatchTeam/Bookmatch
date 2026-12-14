import type { Clock } from '../../../../shared/application/clock.js';
import type { IdGenerator } from '../../../../shared/application/id-generator.js';
import { LoanRequest } from '../../entities/loan-request.entity.js';
import { LoanException } from '../../exceptions/loan.exception.js';
import type { RequestLoanGateway } from './request-loan.gateway.js';
import type { RequestLoanInput } from './request-loan.input.js';
import type { RequestLoanOutput } from './request-loan.output.js';
export class RequestLoanUseCase {
  constructor(
    private readonly gateway: RequestLoanGateway,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}
  async execute(input: RequestLoanInput): Promise<RequestLoanOutput> {
    const book = await this.gateway.findBook(input.bookId);
    if (!book) throw new LoanException('BOOK_NOT_AVAILABLE');
    if (await this.gateway.hasRequested(input.bookId, input.userId))
      throw new LoanException('LOAN_ALREADY_REQUESTED');
    const request = LoanRequest.request({
      id: this.ids.generate(),
      requesterId: input.userId,
      book,
      now: this.clock.now(),
    });
    await this.gateway.createRequest(request);
    const props = request.snapshot;
    return {
      id: props.id,
      bookId: props.bookId,
      status: 'PENDING',
      createdAt: props.createdAt.toISOString(),
    };
  }
}
