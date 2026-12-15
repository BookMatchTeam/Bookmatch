import type { ConversationSummaryView } from '../../gateways/chat-views.js';
export interface ListConversationsGateway {
  listConversations(userId: string): Promise<ConversationSummaryView[]>;
}
