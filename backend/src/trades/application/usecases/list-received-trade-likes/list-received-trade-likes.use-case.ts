import type { ListReceivedTradeLikesGateway } from './list-received-trade-likes.gateway.js';
import type { ListReceivedTradeLikesInput } from './list-received-trade-likes.input.js';
import type { ListReceivedTradeLikesOutput } from './list-received-trade-likes.output.js';

/** Aba Trocas: quem curtiu os livros de troca do usuário (RN-17, RN-18). */
export class ListReceivedTradeLikesUseCase {
  constructor(private readonly gateway: ListReceivedTradeLikesGateway) {}
  async execute(
    input: ListReceivedTradeLikesInput,
  ): Promise<ListReceivedTradeLikesOutput> {
    return { items: await this.gateway.listReceived(input.userId) };
  }
}
