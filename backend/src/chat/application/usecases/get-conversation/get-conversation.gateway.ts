import type { ConversationView } from '../../gateways/chat-views.js';
export interface GetConversationGateway {
  getConversation(
    userId: string,
    conversationId: string,
  ): Promise<ConversationView | null>;
}
