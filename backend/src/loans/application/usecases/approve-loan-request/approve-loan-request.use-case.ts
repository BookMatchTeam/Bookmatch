import type { Clock } from '../../../../shared/application/clock.js';
import type { IdGenerator } from '../../../../shared/application/id-generator.js';
import { LoanException } from '../../exceptions/loan.exception.js';
import type { ApproveLoanRequestGateway } from './approve-loan-request.gateway.js';
import type { ApproveLoanRequestInput } from './approve-loan-request.input.js';
import type { ApproveLoanRequestOutput } from './approve-loan-request.output.js';
export class ApproveLoanRequestUseCase {
  constructor(
    private readonly gateway: ApproveLoanRequestGateway,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}
  async execute(
    input: ApproveLoanRequestInput,
  ): Promise<ApproveLoanRequestOutput> {
    const found = await this.gateway.findApproval(
      input.requestId,
      input.userId,
    );
    if (!found) throw new LoanException('LOAN_REQUEST_NOT_FOUND');
    const now = this.clock.now();
    found.request.approve(found.book, now);
    const conversationId = this.ids.generate();
    await this.gateway.approveRequest({
      request: found.request,
      ownerId: input.userId,
      conversationId,
      messageId: this.ids.generate(),
      now,
    });
    return { conversationId };
  }
}
