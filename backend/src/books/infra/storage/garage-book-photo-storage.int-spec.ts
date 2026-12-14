import { randomUUID } from 'node:crypto';
import { validateEnvironment } from '../../../config/environment.js';
import { ObjectStorageService } from '../../../storage/object-storage.service.js';
import { createS3Client } from '../../../storage/storage.module.js';
import { GarageBookPhotoStorage } from './garage-book-photo-storage.js';

describe('GarageBookPhotoStorage (integração com o Garage)', () => {
  const { storage: config } = validateEnvironment(process.env);
  const objects = new ObjectStorageService(
    createS3Client(config),
    config.bucket,
  );
  const storage = new GarageBookPhotoStorage(objects);

  it('grava em books/<bookId>/photos/<photoId>.webp, lê e apaga (CA-02, RN-12)', async () => {
    // Ids únicos por execução: o Garage de teste não é limpo entre testes.
    const bookId = randomUUID();
    const photoIds = [randomUUID(), randomUUID()];
    const content = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2]);

    for (const photoId of photoIds) {
      await storage.save(bookId, photoId, content);
    }

    await expect(
      objects.get(`books/${bookId}/photos/${photoIds[0]}.webp`),
    ).resolves.toEqual(content);
    await expect(storage.read(bookId, photoIds[1])).resolves.toEqual(content);

    await storage.discard(bookId, photoIds);

    for (const photoId of photoIds) {
      await expect(storage.read(bookId, photoId)).resolves.toBeNull();
    }
  });
});
