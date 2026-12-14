import {
  Controller,
  Get,
  HttpStatus,
  Param,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import type { ServerResponse } from 'node:http';
import { SESSION_COOKIE } from '../../../auth/infra/session/session-cookies.js';
import { SessionGuard } from '../../../auth/infra/session/session.guard.js';
import { ApiErrorResponses } from '../../../shared/infra/http/api-error-responses.js';
import { GetProfilePhotoUseCase } from '../../application/usecases/get-profile-photo/get-profile-photo.use-case.js';

/** O conteúdo de uma foto nunca muda depois de gravado (RN-14). */
const PHOTO_CACHE_CONTROL = 'private, max-age=31536000, immutable';

@ApiTags('profiles')
@Controller('users')
export class GetProfilePhotoController {
  constructor(private readonly getProfilePhoto: GetProfilePhotoUseCase) {}

  @Get(':userId/profile-photo/:photoId')
  @UseGuards(SessionGuard)
  @ApiCookieAuth(SESSION_COOKIE)
  @ApiOperation({
    summary: 'Entrega a foto de perfil atual de um usuário, a quem tem sessão',
  })
  @ApiProduces('image/webp')
  @ApiOkResponse({
    description: 'Arquivo WebP',
    schema: { type: 'string', format: 'binary' },
  })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: ['UNAUTHENTICATED'],
    [HttpStatus.NOT_FOUND]: ['PROFILE_PHOTO_NOT_FOUND'],
  })
  async photo(
    @Param('userId') userId: string,
    @Param('photoId') photoId: string,
    @Res() response: ServerResponse,
  ): Promise<void> {
    const { content } = await this.getProfilePhoto.execute({ userId, photoId });

    response.writeHead(HttpStatus.OK, {
      'Content-Type': 'image/webp',
      'Content-Length': content.byteLength,
      'Cache-Control': PHOTO_CACHE_CONTROL,
    });
    response.end(content);
  }
}
