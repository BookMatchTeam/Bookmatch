import { randomUUID } from 'node:crypto';
import { validateEnvironment } from '../../../config/environment.js';
import { ObjectStorageService } from '../../../storage/object-storage.service.js';
import { createS3Client } from '../../../storage/storage.module.js';
import { GarageProfilePhotoStorage } from './garage-profile-photo-storage.js';

describe('GarageProfilePhotoStorage (integração com o Garage)', () => {
  const { storage: config } = validateEnvironment(process.env);
  const objects = new ObjectStorageService(
    createS3Client(config),
    config.bucket,
  );
  const storage = new GarageProfilePhotoStorage(objects);

  it('grava em users/<userId>/profile-photo/<photoId>.webp, lê e apaga (CA-01, CA-07)', async () => {
    // Ids únicos por execução: o Garage de teste não é limpo entre testes.
    const userId = randomUUID();
    const photoId = randomUUID();
    const content = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2]);

    await storage.save(userId, photoId, content);

    await expect(
      objects.get(`users/${userId}/profile-photo/${photoId}.webp`),
    ).resolves.toEqual(content);
    await expect(storage.read(userId, photoId)).resolves.toEqual(content);

    await storage.discard(userId, photoId);

    await expect(storage.read(userId, photoId)).resolves.toBeNull();
  });
});
