import { Controller, Header, Req, UseGuards, Get } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  SessionGuard,
  type SessionRequest,
} from '../../../auth/infra/session/session.guard.js';
import { SESSION_COOKIE } from '../../../auth/infra/session/session-cookies.js';
import { ApiErrorResponses } from '../../../shared/infra/http/api-error-responses.js';
import { ListConversationsUseCase } from '../../application/usecases/list-conversations/list-conversations.use-case.js';
import { chatSchemas } from './chat.schemas.js';

@ApiTags('chat')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('conversations')
export class ListConversationsController {
  constructor(private readonly useCase: ListConversationsUseCase) {}
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Lista conversas e mensagens não lidas' })
  @ApiResponse({ status: 200, schema: chatSchemas.list })
  @ApiErrorResponses({ '401': ['UNAUTHENTICATED'] })
  async execute(@Req() request: SessionRequest) {
    return this.useCase.execute({ userId: request.sessionClaims!.sub });
  }
}
