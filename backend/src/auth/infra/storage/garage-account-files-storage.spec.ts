import type { LoggerService } from '@nestjs/common';
import type { ObjectStorageService } from '../../../storage/object-storage.service.js';
import { GarageAccountFilesStorage } from './garage-account-files-storage.js';

function setup(
  deleteFolder: (prefix: string) => Promise<void> = async () => undefined,
) {
  const objects = { deleteFolder: vi.fn(deleteFolder) };
  const logger = {
    log: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
  } satisfies LoggerService;
  const storage = new GarageAccountFilesStorage(
    objects as unknown as ObjectStorageService,
    logger,
  );

  return { objects, logger, storage };
}

describe('GarageAccountFilesStorage', () => {
  it('apaga a pasta do usuário e a de cada livro dele (RN-05)', async () => {
    const { objects, logger, storage } = setup();

    await storage.discard('user-1', ['book-1', 'book-2']);

    expect(objects.deleteFolder.mock.calls).toEqual([
      ['users/user-1/'],
      ['books/book-1/'],
      ['books/book-2/'],
    ]);
    expect(logger.error).not.toHaveBeenCalled();
  });

  it('registra as pastas que ficaram, sem rejeitar (CA-05)', async () => {
    const { logger, storage } = setup(async (prefix) => {
      if (prefix !== 'books/book-1/') throw new Error('Garage fora do ar');
    });

    await expect(
      storage.discard('user-1', ['book-1', 'book-2']),
    ).resolves.toBeUndefined();
    expect(logger.error).toHaveBeenCalledWith({
      event: 'account_files_cleanup_failed',
      userId: 'user-1',
      folders: ['users/user-1/', 'books/book-2/'],
    });
  });
});
