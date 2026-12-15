import type { ListSentLoanRequestsGateway } from './list-sent-loan-requests.gateway.js';
import type { ListSentLoanRequestsInput } from './list-sent-loan-requests.input.js';
import type { ListSentLoanRequestsOutput } from './list-sent-loan-requests.output.js';
export class ListSentLoanRequestsUseCase {
  constructor(private readonly gateway: ListSentLoanRequestsGateway) {}
  async execute(
    input: ListSentLoanRequestsInput,
  ): Promise<ListSentLoanRequestsOutput> {
    return this.gateway.listSent(input.userId);
  }
}
