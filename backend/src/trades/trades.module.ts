import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import type { Clock } from '../shared/application/clock.js';
import type { IdGenerator } from '../shared/application/id-generator.js';
import { CLOCK, ID_GENERATOR } from '../shared/infra/shared.module.js';
import { DismissTradeLikeUseCase } from './application/usecases/dismiss-trade-like/dismiss-trade-like.use-case.js';
import type { DismissTradeLikeGateway } from './application/usecases/dismiss-trade-like/dismiss-trade-like.gateway.js';
import { GetTradeShelfUseCase } from './application/usecases/get-trade-shelf/get-trade-shelf.use-case.js';
import type { GetTradeShelfGateway } from './application/usecases/get-trade-shelf/get-trade-shelf.gateway.js';
import { LikeTradeBookUseCase } from './application/usecases/like-trade-book/like-trade-book.use-case.js';
import type { LikeTradeBookGateway } from './application/usecases/like-trade-book/like-trade-book.gateway.js';
import { ListReceivedTradeLikesUseCase } from './application/usecases/list-received-trade-likes/list-received-trade-likes.use-case.js';
import type { ListReceivedTradeLikesGateway } from './application/usecases/list-received-trade-likes/list-received-trade-likes.gateway.js';
import { DismissTradeLikeController } from './infra/http/dismiss-trade-like.controller.js';
import { GetTradeShelfController } from './infra/http/get-trade-shelf.controller.js';
import { LikeTradeBookController } from './infra/http/like-trade-book.controller.js';
import { ListReceivedTradeLikesController } from './infra/http/list-received-trade-likes.controller.js';
import { PrismaTradesGateway } from './infra/persistence/prisma-trades.gateway.js';
import { RealtimeTradeMatchedNotifier } from './infra/realtime/realtime-trade-matched.notifier.js';
import { RealtimeHub } from '../shared/infra/realtime/realtime-hub.js';
import { TRADES_GATEWAY } from './infra/trades.tokens.js';

@Module({
  imports: [AuthModule],
  controllers: [
    LikeTradeBookController,
    ListReceivedTradeLikesController,
    GetTradeShelfController,
    DismissTradeLikeController,
  ],
  providers: [
    { provide: TRADES_GATEWAY, useClass: PrismaTradesGateway },
    {
      provide: LikeTradeBookUseCase,
      useFactory: (
        gateway: LikeTradeBookGateway,
        hub: RealtimeHub,
        ids: IdGenerator,
        clock: Clock,
      ) =>
        new LikeTradeBookUseCase(
          gateway,
          new RealtimeTradeMatchedNotifier(hub),
          ids,
          clock,
        ),
      inject: [TRADES_GATEWAY, RealtimeHub, ID_GENERATOR, CLOCK],
    },
    {
      provide: ListReceivedTradeLikesUseCase,
      useFactory: (gateway: ListReceivedTradeLikesGateway) =>
        new ListReceivedTradeLikesUseCase(gateway),
      inject: [TRADES_GATEWAY],
    },
    {
      provide: GetTradeShelfUseCase,
      useFactory: (gateway: GetTradeShelfGateway) =>
        new GetTradeShelfUseCase(gateway),
      inject: [TRADES_GATEWAY],
    },
    {
      provide: DismissTradeLikeUseCase,
      useFactory: (gateway: DismissTradeLikeGateway, clock: Clock) =>
        new DismissTradeLikeUseCase(gateway, clock),
      inject: [TRADES_GATEWAY, CLOCK],
    },
  ],
})
export class TradesModule {}
