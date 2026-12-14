import { bookFixture } from '../../../testing/book-fixture.js';
import { InMemoryBooksDatabase } from '../../../testing/in-memory-books-database.js';
import { InvalidFeedCursorException } from '../../exceptions/invalid-feed-cursor.exception.js';
import { ListBookFeedUseCase } from './list-book-feed.use-case.js';

// Códigos do IBGE.
const CAMPINAS_SP = 3509502;
const BOM_JESUS_RS = 4302303;
const BOM_JESUS_PI = 2201903;

function setup() {
  const database = new InMemoryBooksDatabase();
  const useCase = new ListBookFeedUseCase({ gateway: database });
  database.addUser({ id: 'bruno', name: 'Bruno Lima', cityId: CAMPINAS_SP });
  database.addUser({ id: 'ana', name: 'Ana Souza', cityId: CAMPINAS_SP });

  return { database, useCase };
}

function at(minute: number): Date {
  return new Date(Date.UTC(2026, 11, 14, 10, minute));
}

describe('ListBookFeedUseCase', () => {
  it('devolve os livros de outras pessoas da mesma cidade, com o dono (CA-01)', async () => {
    const { database, useCase } = setup();
    database.insert(
      bookFixture({
        id: 'book-1',
        ownerId: 'ana',
        photoIds: { DETAIL: 'p-3', COVER: 'p-1', PAGES: 'p-2' },
      }),
    );

    const output = await useCase.execute({ viewerId: 'bruno' });

    expect(output).toEqual({
      items: [
        {
          id: 'book-1',
          title: 'Macunaíma',
          author: 'Mário de Andrade',
          condition: 'GOOD',
          shareTypes: ['LOAN', 'TRADE'],
          loanDays: 21,
          photos: [
            { id: 'p-1', role: 'COVER', width: 1200, height: 1600 },
            { id: 'p-2', role: 'PAGES', width: 1200, height: 1600 },
            { id: 'p-3', role: 'DETAIL', width: 1200, height: 1600 },
          ],
          owner: { id: 'ana', name: 'Ana Souza' },
          createdAt: new Date('2026-12-14T15:30:00.000Z'),
        },
      ],
      nextCursor: null,
    });
  });

  it('não mostra livros de uma cidade com o mesmo nome em outro estado (CA-02)', async () => {
    const { database, useCase } = setup();
    database.addUser({ id: 'carla', name: 'Carla', cityId: BOM_JESUS_RS });
    database.addUser({ id: 'davi', name: 'Davi', cityId: BOM_JESUS_PI });
    database.insert(bookFixture({ id: 'book-rs', ownerId: 'carla' }));

    const output = await useCase.execute({ viewerId: 'davi' });

    expect(output.items).toEqual([]);
  });

  it('não mostra os livros do próprio usuário (CA-03)', async () => {
    const { database, useCase } = setup();
    database.insert(bookFixture({ id: 'mine-1', ownerId: 'ana' }));
    database.insert(bookFixture({ id: 'mine-2', ownerId: 'ana' }));

    const output = await useCase.execute({ viewerId: 'ana' });

    expect(output).toEqual({ items: [], nextCursor: null });
  });

  it('não mostra livros pausados nem removidos (CA-04)', async () => {
    const { database, useCase } = setup();
    database.insert(
      bookFixture({ id: 'paused', ownerId: 'ana', status: 'PAUSED' }),
    );
    database.insert(bookFixture({ id: 'removed', ownerId: 'ana' }));
    database.remove('removed', at(30));
    database.insert(bookFixture({ id: 'available', ownerId: 'ana' }));

    const output = await useCase.execute({ viewerId: 'bruno' });

    expect(output.items.map((book) => book.id)).toEqual(['available']);
  });

  it('usa a cidade atual do usuário (CA-05)', async () => {
    const { database, useCase } = setup();
    database.addUser({ id: 'carla', name: 'Carla', cityId: BOM_JESUS_RS });
    database.insert(bookFixture({ id: 'book-rs', ownerId: 'carla' }));
    database.addUser({ id: 'bruno', name: 'Bruno Lima', cityId: BOM_JESUS_RS });

    const output = await useCase.execute({ viewerId: 'bruno' });

    expect(output.items.map((book) => book.id)).toEqual(['book-rs']);
  });

  it('ordena do mais novo para o mais antigo, desempatando pelo id (CA-06, CA-07)', async () => {
    const { database, useCase } = setup();
    database.insert(bookFixture({ id: 'a', ownerId: 'ana', createdAt: at(1) }));
    database.insert(bookFixture({ id: 'c', ownerId: 'ana', createdAt: at(5) }));
    database.insert(bookFixture({ id: 'b', ownerId: 'ana', createdAt: at(3) }));
    database.insert(bookFixture({ id: 'd', ownerId: 'ana', createdAt: at(3) }));

    const output = await useCase.execute({ viewerId: 'bruno' });

    expect(output.items.map((book) => book.id)).toEqual(['c', 'd', 'b', 'a']);
  });

  it('pagina de 10 em 10 pelo cursor, sem repetir livros (CA-08)', async () => {
    const { database, useCase } = setup();
    for (let minute = 0; minute < 23; minute += 1) {
      database.insert(
        bookFixture({
          id: `book-${String(minute).padStart(2, '0')}`,
          ownerId: 'ana',
          createdAt: at(minute),
        }),
      );
    }

    const first = await useCase.execute({ viewerId: 'bruno' });
    const second = await useCase.execute({
      viewerId: 'bruno',
      cursor: first.nextCursor!,
    });
    const third = await useCase.execute({
      viewerId: 'bruno',
      cursor: second.nextCursor!,
    });

    expect(first.items).toHaveLength(10);
    expect(second.items).toHaveLength(10);
    expect(third.items).toHaveLength(3);
    expect(third.nextCursor).toBeNull();
    const ids = [...first.items, ...second.items, ...third.items].map(
      (book) => book.id,
    );
    expect(new Set(ids).size).toBe(23);
    expect(ids[0]).toBe('book-22');
    expect(ids[22]).toBe('book-00');
  });

  it('devolve nextCursor nulo quando a cidade tem exatamente 10 livros (CA-09)', async () => {
    const { database, useCase } = setup();
    for (let minute = 0; minute < 10; minute += 1) {
      database.insert(
        bookFixture({
          id: `book-${minute}`,
          ownerId: 'ana',
          createdAt: at(minute),
        }),
      );
    }

    const output = await useCase.execute({ viewerId: 'bruno' });

    expect(output.items).toHaveLength(10);
    expect(output.nextCursor).toBeNull();
  });

  it('não repete nem pula livros quando alguém publica entre as páginas (CA-10)', async () => {
    const { database, useCase } = setup();
    for (let minute = 0; minute < 12; minute += 1) {
      database.insert(
        bookFixture({
          id: `book-${String(minute).padStart(2, '0')}`,
          ownerId: 'ana',
          createdAt: at(minute),
        }),
      );
    }

    const first = await useCase.execute({ viewerId: 'bruno' });
    database.insert(
      bookFixture({ id: 'book-new', ownerId: 'ana', createdAt: at(59) }),
    );
    const second = await useCase.execute({
      viewerId: 'bruno',
      cursor: first.nextCursor!,
    });

    expect(second.items.map((book) => book.id)).toEqual(['book-01', 'book-00']);
  });

  it('recusa um cursor que não consegue ler (CA-11)', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({ viewerId: 'bruno', cursor: 'abc' }),
    ).rejects.toThrow(InvalidFeedCursorException);
  });

  it('devolve o feed vazio quando o usuário da sessão não existe mais', async () => {
    const { database, useCase } = setup();
    database.insert(bookFixture({ id: 'book-1', ownerId: 'ana' }));

    await expect(useCase.execute({ viewerId: 'apagado' })).resolves.toEqual({
      items: [],
      nextCursor: null,
    });
  });
});
