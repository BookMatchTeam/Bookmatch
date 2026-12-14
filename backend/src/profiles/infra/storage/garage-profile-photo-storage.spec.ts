import type { LoggerService } from '@nestjs/common';
import type { ObjectStorageService } from '../../../storage/object-storage.service.js';
import { GarageProfilePhotoStorage } from './garage-profile-photo-storage.js';

const userId = '0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10';
const photoId = '0193a3b2-9d10-7c2e-8f11-000000000001';

describe('GarageProfilePhotoStorage', () => {
  it('registra a falha ao apagar e não rejeita (CA-08)', async () => {
    const objects = {
      delete: vi.fn().mockRejectedValue(new Error('Garage fora do ar')),
    } as unknown as ObjectStorageService;
    const logger = { error: vi.fn() } as unknown as LoggerService;
    const storage = new GarageProfilePhotoStorage(objects, logger);

    await expect(storage.discard(userId, photoId)).resolves.toBeUndefined();

    expect(logger.error).toHaveBeenCalledWith({
      event: 'profile_photo_cleanup_failed',
      userId,
      key: `users/${userId}/profile-photo/${photoId}.webp`,
    });
  });
});
