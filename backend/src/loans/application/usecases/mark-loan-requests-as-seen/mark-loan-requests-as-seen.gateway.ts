export interface MarkLoanRequestsAsSeenGateway {
  markSeen(userId: string, bookId: string, now: Date): Promise<boolean>;
}
