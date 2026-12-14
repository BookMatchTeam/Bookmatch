import { bookFixture } from '../../src/books/testing/book-fixture.js';
import {
  createBooksTestApp,
  type BooksTestApp,
} from '../support/books-test-app.js';

const bookA = '0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90';
const bookB = '0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a91';
const coverA = '0193c1a2-7c01-7d22-8b10-1a2b3c4d5e6f';
const pagesA = '0193c1a2-7c02-7e33-9c21-2b3c4d5e6f70';
const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0]);

describe('GET /api/me/books e GET /api/books/:bookId/photos/:photoId (e2e)', () => {
  let testApp: BooksTestApp;

  beforeEach(async () => {
    testApp = await createBooksTestApp();
  });

  afterEach(async () => {
    await testApp.app.close();
  });

  async function get(url: string, userId: string | null = 'user-1') {
    return testApp.request({
      method: 'GET',
      url,
      headers: userId ? { cookie: await testApp.sessionCookie(userId) } : {},
    });
  }

  it('lista os livros do usuário, do mais novo para o mais antigo (CA-25)', async () => {
    for (const [id, day] of [
      ['old', '01'],
      ['new', '10'],
      ['mid', '05'],
    ]) {
      testApp.database.insert(
        bookFixture({ id, createdAt: new Date(`2026-12-${day}T10:00:00Z`) }),
      );
    }
    testApp.database.insert(bookFixture({ id: 'other', ownerId: 'user-2' }));

    const response = await get('/api/me/books');

    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.json().map((book: { id: string }) => book.id)).toEqual([
      'new',
      'mid',
      'old',
    ]);
  });

  it('devolve cada livro no formato da criação, com a url das fotos (RN-15, CA-41)', async () => {
    testApp.database.insert(
      bookFixture({
        id: bookA,
        status: 'PAUSED',
        photoIds: { PAGES: pagesA, COVER: coverA },
        createdAt: new Date('2026-12-14T15:30:00.000Z'),
      }),
    );

    const [book] = (await get('/api/me/books')).json();

    expect(book).toEqual({
      id: bookA,
      title: 'Macunaíma',
      author: 'Mário de Andrade',
      condition: 'GOOD',
      shareTypes: ['LOAN', 'TRADE'],
      loanDays: 21,
      status: 'PAUSED',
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
      createdAt: '2026-12-14T15:30:00.000Z',
    });
  });

  it('não lista livros removidos e responde [] sem livros (CA-26)', async () => {
    testApp.database.insert(bookFixture({ id: 'removed' }));
    testApp.database.remove('removed', new Date());

    const response = await get('/api/me/books');

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([]);
  });

  describe('foto', () => {
    beforeEach(async () => {
      testApp.database.insert(
        bookFixture({ id: bookA, photoIds: { COVER: coverA, PAGES: pagesA } }),
      );
      testApp.database.insert(bookFixture({ id: bookB, ownerId: 'user-2' }));
      await testApp.storage.save(bookA, coverA, webp);
    });

    it.each(['user-1', 'user-2'])(
      'entrega o WebP com cache imutável a %s, dono ou não (CA-27)',
      async (userId) => {
        const response = await get(
          `/api/books/${bookA}/photos/${coverA}`,
          userId,
        );

        expect(response.statusCode).toBe(200);
        expect(response.headers['content-type']).toBe('image/webp');
        expect(response.headers['cache-control']).toBe(
          'private, max-age=31536000, immutable',
        );
        expect(new Uint8Array(response.rawPayload)).toEqual(webp);
      },
    );

    it.each([
      ['de outro livro', `/api/books/${bookB}/photos/${coverA}`],
      [
        'inexistente',
        `/api/books/${bookA}/photos/0193c1a2-7c01-7d22-8b10-000000000000`,
      ],
      ['com id abc', `/api/books/abc/photos/${coverA}`],
      ['sem arquivo no armazenamento', `/api/books/${bookA}/photos/${pagesA}`],
    ])('responde 404 para a foto %s (CA-28, CA-29)', async (_, url) => {
      const response = await get(url);

      expect(response.statusCode).toBe(404);
      expect(response.json().code).toBe('BOOK_PHOTO_NOT_FOUND');
      expect(response.headers['cache-control']).toBeUndefined();
    });

    it('responde 404 para a foto de um livro removido (CA-29)', async () => {
      testApp.database.remove(bookA, new Date());

      const response = await get(`/api/books/${bookA}/photos/${coverA}`);

      expect(response.statusCode).toBe(404);
      expect(response.json().code).toBe('BOOK_PHOTO_NOT_FOUND');
    });
  });

  it.each(['/api/me/books', `/api/books/${bookA}/photos/${coverA}`])(
    'exige sessão em %s (CA-22)',
    async (url) => {
      const response = await get(url, null);

      expect(response.statusCode).toBe(401);
      expect(response.json().code).toBe('UNAUTHENTICATED');
    },
  );
});
