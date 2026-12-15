import { TradeException } from '../../exceptions/trade.exception.js';
import type { GetTradeShelfGateway } from './get-trade-shelf.gateway.js';
import type { GetTradeShelfInput } from './get-trade-shelf.input.js';
import type { GetTradeShelfOutput } from './get-trade-shelf.output.js';

/** Estante de troca de quem curtiu um livro do usuário (RN-19, RN-20). */
export class GetTradeShelfUseCase {
  constructor(private readonly gateway: GetTradeShelfGateway) {}
  async execute(input: GetTradeShelfInput): Promise<GetTradeShelfOutput> {
    const shelf = await this.gateway.getShelf(input.likeId, input.userId);
    if (!shelf) throw new TradeException('TRADE_LIKE_NOT_FOUND');
    return shelf;
  }
}
