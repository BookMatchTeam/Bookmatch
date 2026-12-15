import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import type { Clock } from '../shared/application/clock.js';
import type { IdGenerator } from '../shared/application/id-generator.js';
import { CLOCK, ID_GENERATOR } from '../shared/infra/shared.module.js';
import { RealtimeHub } from '../shared/infra/realtime/realtime-hub.js';
import { RealtimeLoanApprovedNotifier } from './infra/realtime/realtime-loan-approved.notifier.js';
import { PrismaLoansGateway } from './infra/persistence/prisma-loans.gateway.js';
import { LOANS_GATEWAY } from './infra/loans.tokens.js';
import { RequestLoanUseCase } from './application/usecases/request-loan/request-loan.use-case.js';
import type { RequestLoanGateway } from './application/usecases/request-loan/request-loan.gateway.js';
import { RequestLoanController } from './infra/http/request-loan.controller.js';
import { ListReceivedLoanRequestsUseCase } from './application/usecases/list-received-loan-requests/list-received-loan-requests.use-case.js';
import type { ListReceivedLoanRequestsGateway } from './application/usecases/list-received-loan-requests/list-received-loan-requests.gateway.js';
import { ListReceivedLoanRequestsController } from './infra/http/list-received-loan-requests.controller.js';
import { ListBookLoanRequestsUseCase } from './application/usecases/list-book-loan-requests/list-book-loan-requests.use-case.js';
import type { ListBookLoanRequestsGateway } from './application/usecases/list-book-loan-requests/list-book-loan-requests.gateway.js';
import { ListBookLoanRequestsController } from './infra/http/list-book-loan-requests.controller.js';
import { MarkLoanRequestsAsSeenUseCase } from './application/usecases/mark-loan-requests-as-seen/mark-loan-requests-as-seen.use-case.js';
import type { MarkLoanRequestsAsSeenGateway } from './application/usecases/mark-loan-requests-as-seen/mark-loan-requests-as-seen.gateway.js';
import { MarkLoanRequestsAsSeenController } from './infra/http/mark-loan-requests-as-seen.controller.js';
import { ApproveLoanRequestUseCase } from './application/usecases/approve-loan-request/approve-loan-request.use-case.js';
import type { ApproveLoanRequestGateway } from './application/usecases/approve-loan-request/approve-loan-request.gateway.js';
import { ApproveLoanRequestController } from './infra/http/approve-loan-request.controller.js';
import { ListSentLoanRequestsUseCase } from './application/usecases/list-sent-loan-requests/list-sent-loan-requests.use-case.js';
import type { ListSentLoanRequestsGateway } from './application/usecases/list-sent-loan-requests/list-sent-loan-requests.gateway.js';
import { ListSentLoanRequestsController } from './infra/http/list-sent-loan-requests.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [
    RequestLoanController,
    ListReceivedLoanRequestsController,
    ListBookLoanRequestsController,
    MarkLoanRequestsAsSeenController,
    ApproveLoanRequestController,
    ListSentLoanRequestsController,
  ],
  providers: [
    { provide: LOANS_GATEWAY, useClass: PrismaLoansGateway },
    {
      provide: RequestLoanUseCase,
      useFactory: (
        gateway: RequestLoanGateway,
        ids: IdGenerator,
        clock: Clock,
      ) => new RequestLoanUseCase(gateway, ids, clock),
      inject: [LOANS_GATEWAY, ID_GENERATOR, CLOCK],
    },
    {
      provide: ListReceivedLoanRequestsUseCase,
      useFactory: (gateway: ListReceivedLoanRequestsGateway) =>
        new ListReceivedLoanRequestsUseCase(gateway),
      inject: [LOANS_GATEWAY],
    },
    {
      provide: ListBookLoanRequestsUseCase,
      useFactory: (gateway: ListBookLoanRequestsGateway) =>
        new ListBookLoanRequestsUseCase(gateway),
      inject: [LOANS_GATEWAY],
    },
    {
      provide: MarkLoanRequestsAsSeenUseCase,
      useFactory: (gateway: MarkLoanRequestsAsSeenGateway, clock: Clock) =>
        new MarkLoanRequestsAsSeenUseCase(gateway, clock),
      inject: [LOANS_GATEWAY, CLOCK],
    },
    {
      provide: ApproveLoanRequestUseCase,
      useFactory: (
        gateway: ApproveLoanRequestGateway,
        hub: RealtimeHub,
        ids: IdGenerator,
        clock: Clock,
      ) =>
        new ApproveLoanRequestUseCase(
          gateway,
          new RealtimeLoanApprovedNotifier(hub),
          ids,
          clock,
        ),
      inject: [LOANS_GATEWAY, RealtimeHub, ID_GENERATOR, CLOCK],
    },
    {
      provide: ListSentLoanRequestsUseCase,
      useFactory: (gateway: ListSentLoanRequestsGateway) =>
        new ListSentLoanRequestsUseCase(gateway),
      inject: [LOANS_GATEWAY],
    },
  ],
})
export class LoansModule {}
