import type { ListReceivedLoanRequestsGateway } from './list-received-loan-requests.gateway.js';
import type { ListReceivedLoanRequestsInput } from './list-received-loan-requests.input.js';
import type { ListReceivedLoanRequestsOutput } from './list-received-loan-requests.output.js';
export class ListReceivedLoanRequestsUseCase {
  constructor(private readonly gateway: ListReceivedLoanRequestsGateway) {}
  async execute(
    input: ListReceivedLoanRequestsInput,
  ): Promise<ListReceivedLoanRequestsOutput> {
    return this.gateway.listReceived(input.userId);
  }
}
