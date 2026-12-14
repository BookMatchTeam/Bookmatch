import type {
  LoanBook,
  LoanRequest,
} from '../../entities/loan-request.entity.js';
export interface ApproveLoanRequestGateway {
  findApproval(
    requestId: string,
    ownerId: string,
  ): Promise<{ request: LoanRequest; book: LoanBook } | null>;
  approveRequest(input: {
    request: LoanRequest;
    ownerId: string;
    conversationId: string;
    messageId: string;
    now: Date;
  }): Promise<void>;
}
