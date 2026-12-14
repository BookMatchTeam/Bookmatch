import type { MessageView } from '../../gateways/chat-views.js';
export interface SendMessageGateway {
  sendMessage(input: {
    id: string;
    userId: string;
    conversationId: string;
    text: string;
    now: Date;
  }): Promise<MessageView | null>;
}
