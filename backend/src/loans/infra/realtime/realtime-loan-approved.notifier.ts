import type { LoanApprovedNotifier } from '../../application/usecases/approve-loan-request/approve-loan-request.gateway.js';
import type { RealtimeHub } from '../../../shared/infra/realtime/realtime-hub.js';

/** Publica `conversation.created` para os dois participantes (ADR-014). */
export class RealtimeLoanApprovedNotifier implements LoanApprovedNotifier {
  constructor(private readonly hub: RealtimeHub) {}

  conversationOpened(input: {
    conversationId: string;
    participantIds: readonly string[];
  }): void {
    for (const userId of input.participantIds)
      this.hub.publish(userId, {
        type: 'conversation.created',
        conversationId: input.conversationId,
      });
  }
}
