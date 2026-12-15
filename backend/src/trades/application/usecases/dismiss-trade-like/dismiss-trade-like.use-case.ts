import type { Clock } from '../../../../shared/application/clock.js';
import { TradeException } from '../../exceptions/trade.exception.js';
import type { DismissTradeLikeGateway } from './dismiss-trade-like.gateway.js';
import type { DismissTradeLikeInput } from './dismiss-trade-like.input.js';

/** O dono do livro dispensa uma curtida de troca da aba Trocas (RN-17). */
export class DismissTradeLikeUseCase {
  constructor(
    private readonly gateway: DismissTradeLikeGateway,
    private readonly clock: Clock,
  ) {}
  async execute(input: DismissTradeLikeInput): Promise<void> {
    const like = await this.gateway.findReceivedLike(
      input.likeId,
      input.userId,
    );
    if (!like) throw new TradeException('TRADE_LIKE_NOT_FOUND');
    like.dismiss(this.clock.now());
    if (!(await this.gateway.saveDismissal(like)))
      throw new TradeException('TRADE_LIKE_NOT_FOUND');
  }
}
