import {
  Controller,
  Header,
  HttpCode,
  HttpStatus,
  Logger,
  Put,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { SESSION_COOKIE } from '../../../auth/infra/session/session-cookies.js';
import {
  SessionGuard,
  type SessionRequest,
} from '../../../auth/infra/session/session.guard.js';
import { ApiErrorResponses } from '../../../shared/infra/http/api-error-responses.js';
import { profilePhotoUrl } from '../../../shared/infra/http/profile-photo-url.js';
import { ChangeProfilePhotoUseCase } from '../../application/usecases/change-profile-photo/change-profile-photo.use-case.js';
import { ProfilePhotoResponseDto } from './dto/profile-photo.response.dto.js';
import {
  PROFILE_PHOTO_FIELD,
  ProfilePhotoUploadInterceptor,
  type UploadedProfilePhoto,
} from './profile-photo-upload.interceptor.js';

/** Envio e troca da foto de perfil (spec `docs/specs/foto-perfil`). */
@ApiTags('profiles')
@Controller('me/profile-photo')
export class ChangeProfilePhotoController {
  private readonly logger = new Logger(ChangeProfilePhotoController.name);

  constructor(private readonly changeProfilePhoto: ChangeProfilePhotoUseCase) {}

  @Put()
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  // Os guards rodam antes dos interceptors: sem sessão, nada é lido do corpo
  // (RN-18).
  @UseGuards(SessionGuard)
  @UseInterceptors(ProfilePhotoUploadInterceptor)
  @ApiCookieAuth(SESSION_COOKIE)
  @ApiOperation({ summary: 'Envia ou troca a foto de perfil do usuário' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: [PROFILE_PHOTO_FIELD],
      properties: {
        [PROFILE_PHOTO_FIELD]: {
          type: 'string',
          format: 'binary',
          description: 'JPEG, PNG ou WebP, até 10 MB',
        },
      },
    },
  })
  @ApiOkResponse({ type: ProfilePhotoResponseDto })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: ['UNAUTHENTICATED'],
    [HttpStatus.PAYLOAD_TOO_LARGE]: ['PHOTO_TOO_LARGE'],
    [HttpStatus.UNPROCESSABLE_ENTITY]: ['VALIDATION_ERROR', 'INVALID_PHOTO'],
  })
  async change(
    @Req() request: SessionRequest,
    @UploadedFile() file: UploadedProfilePhoto | undefined,
  ): Promise<ProfilePhotoResponseDto> {
    // O SessionGuard só deixa a requisição chegar aqui com as claims.
    const userId = request.sessionClaims!.sub;
    const { photoId } = await this.changeProfilePhoto.execute({
      userId,
      photo: file?.buffer,
    });

    // O conteúdo da foto fica fora do log (RN-12).
    this.logger.log({ event: 'profile_photo_changed', userId, photoId });

    return { photoUrl: profilePhotoUrl(userId, photoId) };
  }
}
