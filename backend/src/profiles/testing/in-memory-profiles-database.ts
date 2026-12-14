import type {
  ChangeProfilePhotoGateway,
  ProfilePhotoReplacement,
} from '../application/usecases/change-profile-photo/change-profile-photo.gateway.js';
import type { GetProfilePhotoGateway } from '../application/usecases/get-profile-photo/get-profile-photo.gateway.js';

/**
 * Coluna `users.profile_photo_id` em memória. `failNextReplace` faz a próxima
 * troca falhar, para testar a limpeza da RN-10.
 */
export class InMemoryProfilesDatabase
  implements ChangeProfilePhotoGateway, GetProfilePhotoGateway
{
  /** Foto atual por usuário: só existem os usuários inseridos. */
  readonly photos = new Map<string, string | null>();
  private failingReplace = false;

  insertUser(userId: string, photoId: string | null = null): void {
    this.photos.set(userId, photoId);
  }

  failNextReplace(): void {
    this.failingReplace = true;
  }

  async replaceProfilePhoto(
    userId: string,
    photoId: string,
  ): Promise<ProfilePhotoReplacement | null> {
    if (this.failingReplace) {
      this.failingReplace = false;
      throw new Error('falha simulada no banco');
    }

    if (!this.photos.has(userId)) {
      return null;
    }

    const previousPhotoId = this.photos.get(userId) ?? null;
    this.photos.set(userId, photoId);

    return { previousPhotoId };
  }

  async findCurrentPhotoId(userId: string): Promise<string | null> {
    return this.photos.get(userId) ?? null;
  }
}
