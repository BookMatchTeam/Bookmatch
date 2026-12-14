import type { IdGenerator } from '../../../../shared/application/id-generator.js';
import { AccountNotFoundException } from '../../exceptions/account-not-found.exception.js';
import { InvalidProfilePhotoRequestException } from '../../exceptions/invalid-profile-photo-request.exception.js';
import { ProfilePhotoTooLargeException } from '../../exceptions/profile-photo-too-large.exception.js';
import type { ChangeProfilePhotoGateway } from './change-profile-photo.gateway.js';
import type { ChangeProfilePhotoInput } from './change-profile-photo.input.js';
import type { ChangeProfilePhotoOutput } from './change-profile-photo.output.js';
import type { ProfilePhotoProcessor } from './profile-photo-processor.gateway.js';
import type { ProfilePhotoStorage } from './profile-photo-storage.gateway.js';

/** Tamanho máximo do arquivo de foto recebido: 10 MB (RN-03). */
export const MAX_PROFILE_PHOTO_BYTES = 10 * 1024 * 1024;

export interface ChangeProfilePhotoDependencies {
  readonly gateway: ChangeProfilePhotoGateway;
  readonly photoProcessor: ProfilePhotoProcessor;
  readonly photoStorage: ProfilePhotoStorage;
  readonly idGenerator: IdGenerator;
}

/**
 * Troca a foto de perfil do usuário da sessão, na ordem da RN-09: validar,
 * tratar, gravar a foto nova, trocar o id no banco e apagar a anterior. Se a
 * troca no banco falhar, a foto nova é apagada (RN-10).
 */
export class ChangeProfilePhotoUseCase {
  constructor(private readonly deps: ChangeProfilePhotoDependencies) {}

  async execute(
    input: ChangeProfilePhotoInput,
  ): Promise<ChangeProfilePhotoOutput> {
    const { userId, photo } = input;

    // 1. Presença e tamanho do arquivo (RN-02, RN-03).
    if (photo === undefined || photo.byteLength === 0) {
      throw new InvalidProfilePhotoRequestException();
    }

    if (photo.byteLength > MAX_PROFILE_PHOTO_BYTES) {
      throw new ProfilePhotoTooLargeException();
    }

    // 2. Tratamento (RN-04, RN-05).
    const processed = await this.deps.photoProcessor.process(photo);

    // 3. Gravação da foto nova (RN-08). Se falhar, nada mudou (RN-10).
    const photoId = this.deps.idGenerator.generate();
    await this.deps.photoStorage.save(userId, photoId, processed.content);

    // 4. Troca no banco, que devolve a foto anterior (RN-09, RN-13).
    let replacement;
    try {
      replacement = await this.deps.gateway.replaceProfilePhoto(
        userId,
        photoId,
      );
    } catch (error) {
      await this.deps.photoStorage.discard(userId, photoId);
      throw error;
    }

    if (replacement === null) {
      await this.deps.photoStorage.discard(userId, photoId);
      throw new AccountNotFoundException();
    }

    // 5. A foto anterior deixou de ser usada (RN-09, RN-11).
    if (replacement.previousPhotoId !== null) {
      await this.deps.photoStorage.discard(userId, replacement.previousPhotoId);
    }

    return { photoId };
  }
}
