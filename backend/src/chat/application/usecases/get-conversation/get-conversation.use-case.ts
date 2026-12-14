import type { GetConversationGateway } from './get-conversation.gateway.js';
import type { GetConversationInput } from './get-conversation.input.js';
import type { GetConversationOutput } from './get-conversation.output.js';
import { ConversationNotFoundException } from '../../exceptions/chat.exception.js';
export class GetConversationUseCase {
  constructor(private readonly gateway: GetConversationGateway) {}
  async execute(input: GetConversationInput): Promise<GetConversationOutput> {
    const result = await this.gateway.getConversation(
      input.userId,
      input.conversationId,
    );
    if (!result) throw new ConversationNotFoundException();
    return result;
  }
}
