import { GenreNotFoundException } from '../application/exceptions/genre-not-found.exception.js';
import type {
  Genre,
  ProfileData,
} from '../application/gateways/profile-data.js';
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
  readonly genres: Genre[] = [];
  readonly profiles = new Map<string, ProfileData>();
  readonly promptSeenAt = new Map<string, Date>();
  async listGenres() {
    return [...this.genres].sort((a, b) =>
      a.name.localeCompare(b.name, 'pt-BR'),
    );
  }
  async findProfile(userId: string) {
    return this.photos.has(userId)
      ? structuredClone(this.profiles.get(userId) ?? { bio: null, genres: [] })
      : null;
  }
  async replaceProfile(
    userId: string,
    bio: string | null,
    genreIds: readonly string[],
  ) {
    if (!this.photos.has(userId)) return null;
    const genres = (await this.listGenres()).filter((genre) =>
      genreIds.includes(genre.id),
    );
    if (genres.length !== genreIds.length) throw new GenreNotFoundException();
    const profile = { bio, genres };
    this.profiles.set(userId, profile);
    return structuredClone(profile);
  }
  async markProfilePromptSeen(userId: string, seenAt: Date) {
    if (!this.photos.has(userId)) return false;
    if (!this.promptSeenAt.has(userId)) this.promptSeenAt.set(userId, seenAt);
    return true;
  }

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
