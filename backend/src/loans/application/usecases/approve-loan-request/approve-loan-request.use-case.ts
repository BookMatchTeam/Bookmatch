import type { Clock } from '../../../../shared/application/clock.js';
import type { IdGenerator } from '../../../../shared/application/id-generator.js';
import { LoanException } from '../../exceptions/loan.exception.js';
import type {
  ApproveLoanRequestGateway,
  LoanApprovedNotifier,
} from './approve-loan-request.gateway.js';
import type { ApproveLoanRequestInput } from './approve-loan-request.input.js';
import type { ApproveLoanRequestOutput } from './approve-loan-request.output.js';

export class ApproveLoanRequestUseCase {
  constructor(
    private readonly gateway: ApproveLoanRequestGateway,
    private readonly notifier: LoanApprovedNotifier,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(
    input: ApproveLoanRequestInput,
  ): Promise<ApproveLoanRequestOutput> {
    const now = this.clock.now();
    const conversationId = this.ids.generate();
    const messageId = this.ids.generate();
    let requesterId = '';
    await this.gateway.approveWithLockedBook(
      {
        requestId: input.requestId,
        ownerId: input.userId,
        conversationId,
        messageId,
        now,
      },
      (snapshot) => {
        if (!snapshot) throw new LoanException('LOAN_REQUEST_NOT_FOUND');
        snapshot.request.approve(snapshot.book, now);
        requesterId = snapshot.request.snapshot.requesterId;
        return snapshot.request;
      },
    );
    this.notifier.conversationOpened({
      conversationId,
      participantIds: [input.userId, requesterId],
    });
    return { conversationId };
  }
}
