import type { MessageSentNotifier } from '../../application/usecases/send-message/send-message.gateway.js';
import type { RealtimeHub } from '../../../shared/infra/realtime/realtime-hub.js';

/**
 * Publica `message.created` para cada participante, com `fromMe` do ponto de
 * vista de quem recebe (ADR-014). Quem enviou também recebe, para as outras
 * abas e aparelhos dele.
 */
export class RealtimeMessageSentNotifier implements MessageSentNotifier {
  constructor(private readonly hub: RealtimeHub) {}

  messageSent(input: Parameters<MessageSentNotifier['messageSent']>[0]): void {
    for (const userId of input.participantIds)
      this.hub.publish(userId, {
        type: 'message.created',
        conversationId: input.conversationId,
        message: {
          id: input.message.id,
          kind: 'TEXT',
          text: input.message.text,
          sentAt: input.message.sentAt.toISOString(),
          fromMe: input.message.senderId === userId,
        },
      });
  }
}
