import { randomUUID } from 'node:crypto';
import type { LoggerService } from '@nestjs/common';
import { validateEnvironment } from '../config/environment.js';
import { ObjectStorageService } from './object-storage.service.js';
import { storageKeys } from './storage-keys.js';
import { createS3Client } from './storage.module.js';

describe('ObjectStorageService (integração com o Garage)', () => {
  const { storage: config } = validateEnvironment(process.env);
  const logger = {
    log: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
  } satisfies LoggerService;
  const service = new ObjectStorageService(
    createS3Client(config),
    config.bucket,
    logger,
  );
  // Chaves únicas por execução: o Garage de teste não é limpo entre testes.
  const key = () => storageKeys.profilePhoto(randomUUID(), randomUUID());

  it('confere o bucket na subida', async () => {
    await service.onModuleInit();

    expect(logger.log).toHaveBeenCalledWith({
      event: 'storage_startup_check_succeeded',
      bucket: config.bucket,
    });
  });

  it('guarda, lê e apaga um arquivo numa pasta', async () => {
    const photoKey = key();
    const content = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3]);

    await service.put(photoKey, content, 'image/webp');
    await expect(service.get(photoKey)).resolves.toEqual(content);

    await service.delete(photoKey);
    await expect(service.get(photoKey)).resolves.toBeNull();
  });

  it('devolve null para um arquivo que não existe e apaga sem erro', async () => {
    const missing = key();

    await expect(service.get(missing)).resolves.toBeNull();
    await expect(service.delete(missing)).resolves.toBeUndefined();
  });

  it('apaga todos os arquivos de uma pasta e preserva as outras', async () => {
    const userId = randomUUID();
    const otherUserId = randomUUID();
    const content = new Uint8Array([1, 2, 3]);
    const photos = [randomUUID(), randomUUID()].map((photoId) =>
      storageKeys.profilePhoto(userId, photoId),
    );
    const otherPhoto = storageKeys.profilePhoto(otherUserId, randomUUID());

    for (const photoKey of [...photos, otherPhoto]) {
      await service.put(photoKey, content, 'image/webp');
    }

    await service.deleteFolder(storageKeys.userFolder(userId));

    for (const photoKey of photos) {
      await expect(service.get(photoKey)).resolves.toBeNull();
    }
    await expect(service.get(otherPhoto)).resolves.toEqual(content);
    await expect(
      service.deleteFolder(storageKeys.userFolder(userId)),
    ).resolves.toBeUndefined();
  });

  it('registra a falha na subida quando o bucket não existe', async () => {
    const other = new ObjectStorageService(
      createS3Client(config),
      'bucket-inexistente',
      logger,
    );

    await other.onModuleInit();

    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'storage_startup_check_failed',
        bucket: 'bucket-inexistente',
      }),
    );
  });
});
