import type { ListConversationsGateway } from './list-conversations.gateway.js';
import type { ListConversationsInput } from './list-conversations.input.js';
import type { ListConversationsOutput } from './list-conversations.output.js';
export class ListConversationsUseCase {
  constructor(private readonly gateway: ListConversationsGateway) {}
  async execute(
    input: ListConversationsInput,
  ): Promise<ListConversationsOutput> {
    return { items: await this.gateway.listConversations(input.userId) };
  }
}
