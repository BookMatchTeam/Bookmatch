import type { Clock } from '../../../../shared/application/clock.js';
import type { IdGenerator } from '../../../../shared/application/id-generator.js';
import { TradeLike } from '../../entities/trade-like.entity.js';
import { TradeException } from '../../exceptions/trade.exception.js';
import type {
  LikeTradeBookGateway,
  TradeMatchedNotifier,
} from './like-trade-book.gateway.js';
import type { LikeTradeBookInput } from './like-trade-book.input.js';
import type { LikeTradeBookOutput } from './like-trade-book.output.js';

/** Curte um livro de troca e dá match quando a curtida é recíproca. */
export class LikeTradeBookUseCase {
  constructor(
    private readonly gateway: LikeTradeBookGateway,
    private readonly notifier: TradeMatchedNotifier,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}
  async execute(input: LikeTradeBookInput): Promise<LikeTradeBookOutput> {
    const book = await this.gateway.findBook(input.bookId);
    if (!book) throw new TradeException('BOOK_NOT_AVAILABLE');
    const now = this.clock.now();
    const like = TradeLike.like({
      id: this.ids.generate(),
      likerId: input.userId,
      book,
      now,
    });
    if (await this.gateway.hasLiked(input.bookId, input.userId))
      throw new TradeException('TRADE_ALREADY_LIKED');
    const match = await this.gateway.saveLike({
      like,
      replyToLikeId: input.replyToLikeId ?? null,
      matchId: this.ids.generate(),
      conversationId: this.ids.generate(),
      messageId: this.ids.generate(),
      now,
    });
    if (match)
      this.notifier.conversationOpened({
        conversationId: match.conversationId,
        participantIds: [input.userId, match.partner.id],
      });
    const props = like.snapshot;
    return {
      id: props.id,
      bookId: props.bookId,
      createdAt: props.createdAt.toISOString(),
      match,
    };
  }
}
