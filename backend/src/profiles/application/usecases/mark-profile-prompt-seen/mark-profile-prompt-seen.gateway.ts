export interface MarkProfilePromptSeenGateway {
  markProfilePromptSeen(userId: string, seenAt: Date): Promise<boolean>;
}
