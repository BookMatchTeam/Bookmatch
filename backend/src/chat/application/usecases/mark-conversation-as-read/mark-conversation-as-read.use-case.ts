import type { Clock } from '../../../../shared/application/clock.js';
import { ConversationNotFoundException } from '../../exceptions/chat.exception.js';
import type { MarkConversationAsReadInput } from './mark-conversation-as-read.input.js';
import type { MarkConversationAsReadGateway } from './mark-conversation-as-read.gateway.js';
export class MarkConversationAsReadUseCase {
  constructor(
    private readonly gateway: MarkConversationAsReadGateway,
    private readonly clock: Clock,
  ) {}
  async execute(input: MarkConversationAsReadInput): Promise<void> {
    if (
      !(await this.gateway.markRead(
        input.userId,
        input.conversationId,
        this.clock.now(),
      ))
    )
      throw new ConversationNotFoundException();
  }
}
