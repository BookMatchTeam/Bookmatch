import { RequireOriginGuard } from '../../../shared/infra/http/require-origin.guard.js';
import {
  Controller,
  Header,
  Req,
  UseGuards,
  Post,
  Param,
  ParseUUIDPipe,
  HttpCode,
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
import { MarkConversationAsReadUseCase } from '../../application/usecases/mark-conversation-as-read/mark-conversation-as-read.use-case.js';

@ApiTags('chat')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('conversations/:conversationId/read')
export class MarkConversationAsReadController {
  constructor(private readonly useCase: MarkConversationAsReadUseCase) {}
  @Post()
  @UseGuards(RequireOriginGuard)
  @HttpCode(204)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Marca uma conversa como lida' })
  @ApiResponse({ status: 204 })
  @ApiErrorResponses({
    '401': ['UNAUTHENTICATED'],
    '403': ['CSRF_CHECK_FAILED'],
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
