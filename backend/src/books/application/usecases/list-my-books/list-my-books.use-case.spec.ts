import { bookFixture } from '../../../testing/book-fixture.js';
import { InMemoryBooksDatabase } from '../../../testing/in-memory-books-database.js';
import { ListMyBooksUseCase } from './list-my-books.use-case.js';

function setup() {
  const database = new InMemoryBooksDatabase();
  const useCase = new ListMyBooksUseCase({ gateway: database });

  return { database, useCase };
}

describe('ListMyBooksUseCase', () => {
  it('devolve os livros do usuário, do mais novo para o mais antigo (CA-25)', async () => {
    const { database, useCase } = setup();
    database.insert(
      bookFixture({ id: 'old', createdAt: new Date('2026-12-01T10:00:00Z') }),
    );
    database.insert(
      bookFixture({ id: 'new', createdAt: new Date('2026-12-10T10:00:00Z') }),
    );
    database.insert(
      bookFixture({ id: 'mid', createdAt: new Date('2026-12-05T10:00:00Z') }),
    );
    database.insert(bookFixture({ id: 'other', ownerId: 'user-2' }));

    const output = await useCase.execute({ ownerId: 'user-1' });

    expect(output.map((book) => book.id)).toEqual(['new', 'mid', 'old']);
  });

  it('não devolve livros removidos (CA-26)', async () => {
    const { database, useCase } = setup();
    database.insert(bookFixture({ id: 'kept' }));
    database.insert(bookFixture({ id: 'removed' }));
    database.remove('removed', new Date('2026-12-14T16:00:00Z'));

    const output = await useCase.execute({ ownerId: 'user-1' });

    expect(output.map((book) => book.id)).toEqual(['kept']);
  });

  it('devolve cada livro com as fotos na ordem COVER, PAGES, DETAIL (RN-15)', async () => {
    const { database, useCase } = setup();
    database.insert(
      bookFixture({
        status: 'PAUSED',
        photoIds: { DETAIL: 'p-3', PAGES: 'p-2', COVER: 'p-1' },
      }),
    );

    const [book] = await useCase.execute({ ownerId: 'user-1' });

    expect(book).toEqual({
      id: 'book-1',
      title: 'Macunaíma',
      author: 'Mário de Andrade',
      condition: 'GOOD',
      shareTypes: ['LOAN', 'TRADE'],
      loanDays: 21,
      status: 'PAUSED',
      photos: [
        { id: 'p-1', role: 'COVER', width: 1200, height: 1600 },
        { id: 'p-2', role: 'PAGES', width: 1200, height: 1600 },
        { id: 'p-3', role: 'DETAIL', width: 1200, height: 1600 },
      ],
      createdAt: new Date('2026-12-14T15:30:00.000Z'),
    });
  });

  it('devolve lista vazia para quem não tem livros', async () => {
    const { useCase } = setup();

    await expect(useCase.execute({ ownerId: 'user-1' })).resolves.toEqual([]);
  });
});
