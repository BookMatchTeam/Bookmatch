import { ProfilePhotoNotFoundException } from '../../exceptions/profile-photo-not-found.exception.js';
import type { GetProfilePhotoGateway } from './get-profile-photo.gateway.js';
import type { GetProfilePhotoInput } from './get-profile-photo.input.js';
import type { GetProfilePhotoOutput } from './get-profile-photo.output.js';
import type { ProfilePhotoReader } from './profile-photo-reader.gateway.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export interface GetProfilePhotoDependencies {
  readonly gateway: GetProfilePhotoGateway;
  readonly photoReader: ProfilePhotoReader;
}

/**
 * Entrega a foto de perfil atual de qualquer usuário a quem tem sessão
 * (RN-14, RN-16). Ids fora do formato, usuário inexistente, foto que não é a
 * atual ou arquivo ausente respondem do mesmo jeito: foto não encontrada
 * (RN-17).
 */
export class GetProfilePhotoUseCase {
  constructor(private readonly deps: GetProfilePhotoDependencies) {}

  async execute(input: GetProfilePhotoInput): Promise<GetProfilePhotoOutput> {
    const { userId, photoId } = input;

    if (
      !UUID.test(userId) ||
      !UUID.test(photoId) ||
      (await this.deps.gateway.findCurrentPhotoId(userId)) !== photoId
    ) {
      throw new ProfilePhotoNotFoundException();
    }

    const content = await this.deps.photoReader.read(userId, photoId);

    if (content === null) {
      throw new ProfilePhotoNotFoundException();
    }

    return { content };
  }
}
