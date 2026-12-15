export interface MarkConversationAsReadGateway {
  markRead(userId: string, conversationId: string, now: Date): Promise<boolean>;
}
