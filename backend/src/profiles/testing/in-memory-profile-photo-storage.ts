import type { ProfilePhotoStorage } from '../application/usecases/change-profile-photo/profile-photo-storage.gateway.js';
import type { ProfilePhotoReader } from '../application/usecases/get-profile-photo/profile-photo-reader.gateway.js';

/**
 * Armazenamento de fotos de perfil em memória. `failNextSave` faz a próxima
 * gravação falhar, para testar a RN-10.
 */
export class InMemoryProfilePhotoStorage
  implements ProfilePhotoStorage, ProfilePhotoReader
{
  readonly files = new Map<string, Uint8Array>();
  readonly discarded: { userId: string; photoId: string }[] = [];
  private failingSave = false;

  failNextSave(): void {
    this.failingSave = true;
  }

  async save(
    userId: string,
    photoId: string,
    content: Uint8Array,
  ): Promise<void> {
    if (this.failingSave) {
      this.failingSave = false;
      throw new Error('falha simulada no armazenamento');
    }

    this.files.set(key(userId, photoId), content);
  }

  async discard(userId: string, photoId: string): Promise<void> {
    this.discarded.push({ userId, photoId });
    this.files.delete(key(userId, photoId));
  }

  async read(userId: string, photoId: string): Promise<Uint8Array | null> {
    return this.files.get(key(userId, photoId)) ?? null;
  }

  has(userId: string, photoId: string): boolean {
    return this.files.has(key(userId, photoId));
  }
}

function key(userId: string, photoId: string): string {
  return `${userId}/${photoId}`;
}
