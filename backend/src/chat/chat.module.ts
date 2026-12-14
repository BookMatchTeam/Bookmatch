import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import type { Clock } from '../shared/application/clock.js';
import type { IdGenerator } from '../shared/application/id-generator.js';
import { CLOCK, ID_GENERATOR } from '../shared/infra/shared.module.js';
import { RealtimeHub } from '../shared/infra/realtime/realtime-hub.js';
import { ChatRealtimeServer } from './infra/realtime/chat-realtime.server.js';
import { RealtimeMessageSentNotifier } from './infra/realtime/realtime-message-sent.notifier.js';
import { PrismaChatGateway } from './infra/persistence/prisma-chat.gateway.js';
import { CHAT_GATEWAY } from './infra/chat.tokens.js';
import { ListConversationsUseCase } from './application/usecases/list-conversations/list-conversations.use-case.js';
import type { ListConversationsGateway } from './application/usecases/list-conversations/list-conversations.gateway.js';
import { ListConversationsController } from './infra/http/list-conversations.controller.js';
import { GetConversationUseCase } from './application/usecases/get-conversation/get-conversation.use-case.js';
import type { GetConversationGateway } from './application/usecases/get-conversation/get-conversation.gateway.js';
import { GetConversationController } from './infra/http/get-conversation.controller.js';
import { SendMessageUseCase } from './application/usecases/send-message/send-message.use-case.js';
import type { SendMessageGateway } from './application/usecases/send-message/send-message.gateway.js';
import { SendMessageController } from './infra/http/send-message.controller.js';
import { MarkConversationAsReadUseCase } from './application/usecases/mark-conversation-as-read/mark-conversation-as-read.use-case.js';
import type { MarkConversationAsReadGateway } from './application/usecases/mark-conversation-as-read/mark-conversation-as-read.gateway.js';
import { MarkConversationAsReadController } from './infra/http/mark-conversation-as-read.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [
    ListConversationsController,
    GetConversationController,
    SendMessageController,
    MarkConversationAsReadController,
  ],
  providers: [
    { provide: CHAT_GATEWAY, useClass: PrismaChatGateway },
    ChatRealtimeServer,
    {
      provide: ListConversationsUseCase,
      useFactory: (gateway: ListConversationsGateway) =>
        new ListConversationsUseCase(gateway),
      inject: [CHAT_GATEWAY],
    },
    {
      provide: GetConversationUseCase,
      useFactory: (gateway: GetConversationGateway) =>
        new GetConversationUseCase(gateway),
      inject: [CHAT_GATEWAY],
    },
    {
      provide: SendMessageUseCase,
      useFactory: (
        gateway: SendMessageGateway,
        hub: RealtimeHub,
        ids: IdGenerator,
        clock: Clock,
      ) =>
        new SendMessageUseCase(
          gateway,
          new RealtimeMessageSentNotifier(hub),
          ids,
          clock,
        ),
      inject: [CHAT_GATEWAY, RealtimeHub, ID_GENERATOR, CLOCK],
    },
    {
      provide: MarkConversationAsReadUseCase,
      useFactory: (gateway: MarkConversationAsReadGateway, clock: Clock) =>
        new MarkConversationAsReadUseCase(gateway, clock),
      inject: [CHAT_GATEWAY, CLOCK],
    },
  ],
})
export class ChatModule {}
