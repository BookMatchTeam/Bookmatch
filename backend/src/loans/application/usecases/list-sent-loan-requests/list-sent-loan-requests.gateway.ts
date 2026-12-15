import type { SentLoansView } from '../../gateways/loan-views.js';
export interface ListSentLoanRequestsGateway {
  listSent(userId: string): Promise<SentLoansView>;
}
