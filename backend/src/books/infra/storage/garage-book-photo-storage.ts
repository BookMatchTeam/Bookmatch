import { Logger, type LoggerService } from '@nestjs/common';
import type { ObjectStorageService } from '../../../storage/object-storage.service.js';
import { storageKeys } from '../../../storage/storage-keys.js';
import type { BookPhotoStorage } from '../../application/usecases/create-book/book-photo-storage.gateway.js';
import type { BookPhotoReader } from '../../application/usecases/get-book-photo/book-photo-reader.gateway.js';

const WEBP = 'image/webp';

/**
 * Fotos de livros no Garage (ADR-006). A chave é sempre montada pelo
 * `storageKeys` e nunca guardada no banco (RN-10).
 */
export class GarageBookPhotoStorage
  implements BookPhotoStorage, BookPhotoReader
{
  constructor(
    private readonly objects: ObjectStorageService,
    private readonly logger: LoggerService = new Logger(
      GarageBookPhotoStorage.name,
    ),
  ) {}

  async save(
    bookId: string,
    photoId: string,
    content: Uint8Array,
  ): Promise<void> {
    await this.objects.put(
      storageKeys.bookPhoto(bookId, photoId),
      content,
      WEBP,
    );
  }

  read(bookId: string, photoId: string): Promise<Uint8Array | null> {
    return this.objects.get(storageKeys.bookPhoto(bookId, photoId));
  }

  async discard(bookId: string, photoIds: readonly string[]): Promise<void> {
    const keys = photoIds.map((photoId) =>
      storageKeys.bookPhoto(bookId, photoId),
    );
    const results = await Promise.allSettled(
      keys.map((key) => this.objects.delete(key)),
    );
    const remaining = keys.filter(
      (_, index) => results[index].status === 'rejected',
    );

    if (remaining.length > 0) {
      this.logger.error({
        event: 'book_photo_cleanup_failed',
        bookId,
        keys: remaining,
      });
    }
  }
}
