import { RequireOriginGuard } from '../../../shared/infra/http/require-origin.guard.js';
import {
  Controller,
  Header,
  Req,
  UseGuards,
  Post,
  Param,
  ParseUUIDPipe,
  Body,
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
import { SendMessageUseCase } from '../../application/usecases/send-message/send-message.use-case.js';
import { chatSchemas } from './chat.schemas.js';
import { SendMessageRequestDto } from './dto/send-message.request.dto.js';

@ApiTags('chat')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(SessionGuard)
@Controller('conversations/:conversationId/messages')
export class SendMessageController {
  constructor(private readonly useCase: SendMessageUseCase) {}
  @Post()
  @UseGuards(RequireOriginGuard)
  @HttpCode(201)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Envia texto e marca a conversa como lida' })
  @ApiResponse({ status: 201, schema: chatSchemas.message })
  @ApiErrorResponses({
    '401': ['UNAUTHENTICATED'],
    '403': ['CSRF_CHECK_FAILED'],
    '404': ['CONVERSATION_NOT_FOUND'],
    '422': ['VALIDATION_ERROR', 'INVALID_MESSAGE_TEXT'],
  })
  async execute(
    @Req() request: SessionRequest,
    @Param('conversationId', new ParseUUIDPipe({ errorHttpStatusCode: 422 }))
    conversationId: string,
    @Body() body: SendMessageRequestDto,
  ) {
    return this.useCase.execute({
      userId: request.sessionClaims!.sub,
      conversationId: conversationId,
      text: body.text,
    });
  }
}
