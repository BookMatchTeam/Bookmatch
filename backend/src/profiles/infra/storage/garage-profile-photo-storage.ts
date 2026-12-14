import { Logger, type LoggerService } from '@nestjs/common';
import type { ObjectStorageService } from '../../../storage/object-storage.service.js';
import { storageKeys } from '../../../storage/storage-keys.js';
import type { ProfilePhotoStorage } from '../../application/usecases/change-profile-photo/profile-photo-storage.gateway.js';
import type { ProfilePhotoReader } from '../../application/usecases/get-profile-photo/profile-photo-reader.gateway.js';

const WEBP = 'image/webp';

/**
 * Fotos de perfil no Garage (ADR-006). A chave é sempre montada pelo
 * `storageKeys`; o banco guarda só o id da foto atual (RN-08).
 */
export class GarageProfilePhotoStorage
  implements ProfilePhotoStorage, ProfilePhotoReader
{
  constructor(
    private readonly objects: ObjectStorageService,
    private readonly logger: LoggerService = new Logger(
      GarageProfilePhotoStorage.name,
    ),
  ) {}

  async save(
    userId: string,
    photoId: string,
    content: Uint8Array,
  ): Promise<void> {
    await this.objects.put(
      storageKeys.profilePhoto(userId, photoId),
      content,
      WEBP,
    );
  }

  read(userId: string, photoId: string): Promise<Uint8Array | null> {
    return this.objects.get(storageKeys.profilePhoto(userId, photoId));
  }

  async discard(userId: string, photoId: string): Promise<void> {
    const key = storageKeys.profilePhoto(userId, photoId);

    try {
      await this.objects.delete(key);
    } catch {
      // A resposta não muda: a foto que ficou é só registrada (RN-11).
      this.logger.error({ event: 'profile_photo_cleanup_failed', userId, key });
    }
  }
}
