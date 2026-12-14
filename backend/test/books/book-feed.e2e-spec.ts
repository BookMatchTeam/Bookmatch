import { bookFixture } from '../../src/books/testing/book-fixture.js';
import {
  createBooksTestApp,
  type BooksTestApp,
} from '../support/books-test-app.js';

const CAMPINAS_SP = 3509502;
const bookA = '0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90';
const coverA = '0193c1a2-7c01-7d22-8b10-1a2b3c4d5e6f';
const pagesA = '0193c1a2-7c02-7e33-9c21-2b3c4d5e6f70';
const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0]);

describe('GET /api/books/feed (e2e)', () => {
  let testApp: BooksTestApp;

  beforeEach(async () => {
    testApp = await createBooksTestApp();
    testApp.database.addUser({
      id: 'ana',
      name: 'Ana Souza',
      cityId: CAMPINAS_SP,
    });
    testApp.database.addUser({
      id: 'bruno',
      name: 'Bruno Lima',
      cityId: CAMPINAS_SP,
    });
  });

  afterEach(async () => {
    await testApp.app.close();
  });

  async function get(url: string, userId: string | null = 'bruno') {
    return testApp.request({
      method: 'GET',
      url,
      headers: userId ? { cookie: await testApp.sessionCookie(userId) } : {},
    });
  }

  it('devolve os livros da cidade com o dono e sem status (CA-01, CA-12)', async () => {
    testApp.database.insert(
      bookFixture({
        id: bookA,
        ownerId: 'ana',
        photoIds: { PAGES: pagesA, COVER: coverA },
        createdAt: new Date('2026-12-14T15:30:00.000Z'),
      }),
    );

    const response = await get('/api/books/feed');

    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.json()).toEqual({
      items: [
        {
          id: bookA,
          title: 'Macunaíma',
          author: 'Mário de Andrade',
          condition: 'GOOD',
          shareTypes: ['LOAN', 'TRADE'],
          loanDays: 21,
          photos: [
            {
              id: coverA,
              role: 'COVER',
              width: 1200,
              height: 1600,
              url: `/api/books/${bookA}/photos/${coverA}`,
            },
            {
              id: pagesA,
              role: 'PAGES',
              width: 1200,
              height: 1600,
              url: `/api/books/${bookA}/photos/${pagesA}`,
            },
          ],
          owner: { id: 'ana', name: 'Ana Souza' },
          createdAt: '2026-12-14T15:30:00.000Z',
        },
      ],
      nextCursor: null,
    });
  });

  it('pagina pelo nextCursor da resposta anterior (CA-08)', async () => {
    for (let minute = 0; minute < 23; minute += 1) {
      testApp.database.insert(
        bookFixture({
          id: `book-${String(minute).padStart(2, '0')}`,
          ownerId: 'ana',
          createdAt: new Date(Date.UTC(2026, 11, 14, 10, minute)),
        }),
      );
    }

    const pages = [];
    let url = '/api/books/feed';
    for (let index = 0; index < 3; index += 1) {
      const body = (await get(url)).json();
      pages.push(body.items.length);
      url = `/api/books/feed?cursor=${encodeURIComponent(body.nextCursor ?? '')}`;
      if (body.nextCursor === null) break;
    }

    expect(pages).toEqual([10, 10, 3]);
  });

  it('devolve items vazio e nextCursor nulo sem livros na cidade (CA-03)', async () => {
    testApp.database.insert(bookFixture({ id: 'mine', ownerId: 'bruno' }));

    const response = await get('/api/books/feed');

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ items: [], nextCursor: null });
  });

  it.each(['', 'abc', 'abc+/='])(
    'recusa o cursor %j com 422 VALIDATION_ERROR (CA-11)',
    async (cursor) => {
      const response = await get(
        `/api/books/feed?cursor=${encodeURIComponent(cursor)}`,
      );

      expect(response.statusCode).toBe(422);
      expect(response.json().code).toBe('VALIDATION_ERROR');
    },
  );

  it('exige sessão (CA-13)', async () => {
    const response = await get('/api/books/feed', null);

    expect(response.statusCode).toBe(401);
    expect(response.json().code).toBe('UNAUTHENTICATED');
  });

  it('entrega a foto de um livro do feed a quem não é o dono (CA-14)', async () => {
    testApp.database.insert(
      bookFixture({
        id: bookA,
        ownerId: 'ana',
        photoIds: { COVER: coverA, PAGES: pagesA },
      }),
    );
    await testApp.storage.save(bookA, coverA, webp);
    const [book] = (await get('/api/books/feed')).json().items;

    const response = await get(book.photos[0].url);

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toBe('image/webp');
  });
});
