import type { Clock } from '../../../../shared/application/clock.js';
import type { IdGenerator } from '../../../../shared/application/id-generator.js';
import { MessageText } from '../../entities/vo/message-text.vo.js';
import { ConversationNotFoundException } from '../../exceptions/chat.exception.js';
import type {
  MessageSentNotifier,
  SendMessageGateway,
} from './send-message.gateway.js';
import type { SendMessageInput } from './send-message.input.js';
import type { SendMessageOutput } from './send-message.output.js';

export class SendMessageUseCase {
  constructor(
    private readonly gateway: SendMessageGateway,
    private readonly notifier: MessageSentNotifier,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(input: SendMessageInput): Promise<SendMessageOutput> {
    const text = MessageText.create(input.text);
    const sent = await this.gateway.sendMessage({
      ...input,
      text: text.value,
      id: this.ids.generate(),
      now: this.clock.now(),
    });
    if (!sent) throw new ConversationNotFoundException();
    this.notifier.messageSent({
      conversationId: input.conversationId,
      message: sent.message,
      participantIds: sent.participantIds,
    });
    return {
      id: sent.message.id,
      kind: 'TEXT',
      text: sent.message.text,
      sentAt: sent.message.sentAt.toISOString(),
      fromMe: true,
    };
  }
}
