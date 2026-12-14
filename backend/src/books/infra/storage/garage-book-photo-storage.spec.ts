import type { LoggerService } from '@nestjs/common';
import type { ObjectStorageService } from '../../../storage/object-storage.service.js';
import { GarageBookPhotoStorage } from './garage-book-photo-storage.js';

function setup(remove: (key: string) => Promise<void> = async () => undefined) {
  const objects = {
    put: vi.fn(async () => undefined),
    get: vi.fn(async () => new Uint8Array([1])),
    delete: vi.fn(remove),
  };
  const logger = {
    log: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
  } satisfies LoggerService;
  const storage = new GarageBookPhotoStorage(
    objects as unknown as ObjectStorageService,
    logger,
  );

  return { objects, logger, storage };
}

describe('GarageBookPhotoStorage', () => {
  it('grava a foto na pasta do livro, como WebP (RN-10)', async () => {
    const { objects, storage } = setup();

    await storage.save('book-1', 'photo-1', new Uint8Array([7]));

    expect(objects.put).toHaveBeenCalledWith(
      'books/book-1/photos/photo-1.webp',
      new Uint8Array([7]),
      'image/webp',
    );
  });

  it('lê a foto pela chave montada (RN-16)', async () => {
    const { objects, storage } = setup();

    await expect(storage.read('book-1', 'photo-1')).resolves.toEqual(
      new Uint8Array([1]),
    );
    expect(objects.get).toHaveBeenCalledWith(
      'books/book-1/photos/photo-1.webp',
    );
  });

  it('apaga as fotos de um livro que não foi gravado (RN-12)', async () => {
    const { objects, logger, storage } = setup();

    await storage.discard('book-1', ['photo-1', 'photo-2']);

    expect(objects.delete.mock.calls).toEqual([
      ['books/book-1/photos/photo-1.webp'],
      ['books/book-1/photos/photo-2.webp'],
    ]);
    expect(logger.error).not.toHaveBeenCalled();
  });

  it('registra as chaves que ficaram quando apagar falha, sem rejeitar (CA-20)', async () => {
    const { logger, storage } = setup(async (key) => {
      if (key.includes('photo-2')) {
        throw new Error('Garage fora do ar');
      }
    });

    await expect(
      storage.discard('book-1', ['photo-1', 'photo-2']),
    ).resolves.toBeUndefined();
    expect(logger.error).toHaveBeenCalledWith({
      event: 'book_photo_cleanup_failed',
      bookId: 'book-1',
      keys: ['books/book-1/photos/photo-2.webp'],
    });
  });
});
