import type { GetTradeShelfOutput } from './get-trade-shelf.output.js';
export interface GetTradeShelfGateway {
  /**
   * Estante de troca de quem fez a curtida pendente, para o dono do livro
   * curtido (RN-19, RN-20); `null` se a curtida não está disponível.
   */
  getShelf(
    likeId: string,
    ownerId: string,
  ): Promise<GetTradeShelfOutput | null>;
}
