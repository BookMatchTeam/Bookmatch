import type { ReceivedTradeLikeView } from '../../gateways/trade-views.js';
export interface ListReceivedTradeLikesGateway {
  /** Curtidas pendentes nos livros de troca do dono, das mais recentes (RN-17). */
  listReceived(ownerId: string): Promise<ReceivedTradeLikeView[]>;
}
