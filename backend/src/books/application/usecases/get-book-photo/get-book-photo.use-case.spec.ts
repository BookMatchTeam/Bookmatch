import { bookFixture } from '../../../testing/book-fixture.js';
import { InMemoryBookPhotoStorage } from '../../../testing/in-memory-book-photo-storage.js';
import { InMemoryBooksDatabase } from '../../../testing/in-memory-books-database.js';
import { BookPhotoNotFoundException } from '../../exceptions/book-photo-not-found.exception.js';
import { GetBookPhotoUseCase } from './get-book-photo.use-case.js';

const bookA = '0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90';
const bookB = '0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a91';
const photoA = '0193c1a2-7c01-7d22-8b10-1a2b3c4d5e6f';
const content = new Uint8Array([0x52, 0x49, 0x46, 0x46]);

async function setup() {
  const database = new InMemoryBooksDatabase();
  const storage = new InMemoryBookPhotoStorage();
  database.insert(
    bookFixture({ id: bookA, photoIds: { COVER: photoA, PAGES: 'pages-a' } }),
  );
  database.insert(bookFixture({ id: bookB, ownerId: 'user-2' }));
  await storage.save(bookA, photoA, content);
  const useCase = new GetBookPhotoUseCase({
    gateway: database,
    photoReader: storage,
  });

  return { database, storage, useCase };
}

describe('GetBookPhotoUseCase', () => {
  it('devolve o arquivo da foto (CA-27)', async () => {
    const { useCase } = await setup();

    await expect(
      useCase.execute({ bookId: bookA, photoId: photoA }),
    ).resolves.toEqual({ content });
  });

  it.each([
    ['com o id de outro livro', bookB, photoA],
    ['inexistente', bookA, '0193c1a2-7c01-7d22-8b10-000000000000'],
    ['com id do livro fora do formato', 'abc', photoA],
    ['com id da foto fora do formato', bookA, 'abc'],
    ['com caminho no id', '../users', photoA],
  ])('recusa a foto %s (CA-28)', async (_, bookId, photoId) => {
    const { useCase } = await setup();

    await expect(useCase.execute({ bookId, photoId })).rejects.toThrow(
      BookPhotoNotFoundException,
    );
  });

  it('recusa a foto de um livro removido (CA-29)', async () => {
    const { database, useCase } = await setup();
    database.remove(bookA, new Date('2026-12-14T16:00:00Z'));

    await expect(
      useCase.execute({ bookId: bookA, photoId: photoA }),
    ).rejects.toThrow(BookPhotoNotFoundException);
  });

  it('recusa a foto cujo arquivo não está no armazenamento (CA-29)', async () => {
    const { storage, useCase } = await setup();
    await storage.discard(bookA, [photoA]);

    await expect(
      useCase.execute({ bookId: bookA, photoId: photoA }),
    ).rejects.toThrow(BookPhotoNotFoundException);
  });
});
