import {
  Controller,
  Header,
  Req,
  UseGuards,
  Get,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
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
import { GetConversationUseCase } from '../../application/usecases/get-conversation/get-conversation.use-case.js';
import { chatSchemas } from './chat.schemas.js';

@ApiTags('chat')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('conversations/:conversationId')
export class GetConversationController {
  constructor(private readonly useCase: GetConversationUseCase) {}
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Lê uma conversa sem marcar como lida' })
  @ApiResponse({ status: 200, schema: chatSchemas.conversation })
  @ApiErrorResponses({
    '401': ['UNAUTHENTICATED'],
    '404': ['CONVERSATION_NOT_FOUND'],
    '422': ['VALIDATION_ERROR'],
  })
  async execute(
    @Req() request: SessionRequest,
    @Param('conversationId', new ParseUUIDPipe({ errorHttpStatusCode: 422 }))
    conversationId: string,
  ) {
    return this.useCase.execute({
      userId: request.sessionClaims!.sub,
      conversationId: conversationId,
    });
  }
}
