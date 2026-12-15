import type { ReceivedLoansView } from '../../gateways/loan-views.js';
export interface ListReceivedLoanRequestsGateway {
  listReceived(userId: string): Promise<ReceivedLoansView>;
}
