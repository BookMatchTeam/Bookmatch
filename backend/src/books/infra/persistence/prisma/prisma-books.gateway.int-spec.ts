import { validateEnvironment } from '../../../../config/environment.js';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import { resetDatabase } from '../../../../../test/support/test-database.js';
import { Book } from '../../../application/entities/book.entity.js';
import { BookPhoto } from '../../../application/entities/book-photo.entity.js';
import { BookAuthor } from '../../../application/entities/vo/book-author.vo.js';
import { BookCondition } from '../../../application/entities/vo/book-condition.vo.js';
import { BookTitle } from '../../../application/entities/vo/book-title.vo.js';
import { Sharing } from '../../../application/entities/vo/sharing.vo.js';
import { PrismaCreateBookGateway } from './prisma-create-book.gateway.js';
import { PrismaGetBookPhotoGateway } from './prisma-get-book-photo.gateway.js';
import { PrismaListMyBooksGateway } from './prisma-list-my-books.gateway.js';

const now = new Date('2026-12-14T15:30:00.000Z');

function publish(
  id: string,
  ownerId: string,
  createdAt: Date,
  sharing = Sharing.create(['TRADE', 'LOAN'], 21),
): Book {
  return Book.publish({
    id,
    ownerId,
    title: BookTitle.create('Macunaíma'),
    author: BookAuthor.create('Mário de Andrade'),
    condition: BookCondition.create('GOOD'),
    sharing,
    photos: (['DETAIL', 'COVER', 'PAGES'] as const).map((role) =>
      BookPhoto.create({
        id: `${id}-${role.toLowerCase()}`,
        role,
        width: 1200,
        height: 1600,
        sizeBytes: 184_320,
        now: createdAt,
      }),
    ),
    now: createdAt,
  });
}

describe('gateways Prisma de books (integração)', () => {
  let prisma: PrismaService;
  let create: PrismaCreateBookGateway;
  let list: PrismaListMyBooksGateway;
  let photos: PrismaGetBookPhotoGateway;

  beforeAll(() => {
    prisma = new PrismaService(validateEnvironment(process.env));
    create = new PrismaCreateBookGateway(prisma);
    list = new PrismaListMyBooksGateway(prisma);
    photos = new PrismaGetBookPhotoGateway(prisma);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    for (const id of ['user-1', 'user-2']) {
      await prisma.user.create({
        data: {
          id,
          name: 'Ana Souza',
          email: `${id}@exemplo.com`,
          passwordHash: '$argon2id$hash',
          // São Paulo (IBGE), das tabelas de referência populadas pela migration.
          cityId: 3550308,
          status: 'ACTIVE',
          createdAt: now,
        },
      });
    }
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('grava o livro, as formas e as fotos (CA-01) e os lê de volta', async () => {
    await create.createBook(publish('book-1', 'user-1', now));

    const shareTypes = await prisma.bookShareType.findMany({
      where: { bookId: 'book-1' },
    });
    expect(shareTypes.map((row) => row.shareType).sort()).toEqual([
      'LOAN',
      'TRADE',
    ]);
    const [book] = await list.listBooksByOwner('user-1');
    expect(book.title.value).toBe('Macunaíma');
    expect(book.condition.value).toBe('GOOD');
    expect(book.status).toBe('AVAILABLE');
    expect(book.sharing.types).toEqual(['LOAN', 'TRADE']);
    expect(book.sharing.loanDays).toBe(21);
    expect(book.createdAt).toEqual(now);
    expect(book.photos.map((photo) => [photo.id, photo.role])).toEqual([
      ['book-1-cover', 'COVER'],
      ['book-1-pages', 'PAGES'],
      ['book-1-detail', 'DETAIL'],
    ]);
    expect(book.photos[0].sizeBytes).toBe(184_320);
  });

  it('grava loan_days nulo sem empréstimo (CA-09)', async () => {
    await create.createBook(
      publish('book-1', 'user-1', now, Sharing.create(['DONATION'], null)),
    );

    const row = await prisma.book.findUniqueOrThrow({
      where: { id: 'book-1' },
    });
    expect(row.loanDays).toBeNull();
  });

  it('não grava nada quando uma parte da escrita falha (RN-11)', async () => {
    await create.createBook(publish('book-1', 'user-1', now));
    // O mesmo id de foto viola a chave primária de book_photos.
    const clash = publish('book-2', 'user-1', now);
    Object.defineProperty(clash.photos[0], 'id', { value: 'book-1-cover' });

    await expect(create.createBook(clash)).rejects.toThrow();
    await expect(
      prisma.book.findUnique({ where: { id: 'book-2' } }),
    ).resolves.toBeNull();
    await expect(
      prisma.bookShareType.count({ where: { bookId: 'book-2' } }),
    ).resolves.toBe(0);
  });

  it('lista só os livros não removidos do dono, do mais novo para o mais antigo (CA-25, CA-26)', async () => {
    await create.createBook(
      publish('old', 'user-1', new Date('2026-12-01T10:00:00Z')),
    );
    await create.createBook(
      publish('new', 'user-1', new Date('2026-12-10T10:00:00Z')),
    );
    await create.createBook(
      publish('mid', 'user-1', new Date('2026-12-05T10:00:00Z')),
    );
    await create.createBook(publish('removed', 'user-1', now));
    await create.createBook(publish('other', 'user-2', now));
    await prisma.book.update({
      where: { id: 'removed' },
      data: { deletedAt: now },
    });

    const books = await list.listBooksByOwner('user-1');

    expect(books.map((book) => book.id)).toEqual(['new', 'mid', 'old']);
  });

  it('confere se a foto é do livro e se o livro não foi removido (RN-18)', async () => {
    await create.createBook(publish('book-1', 'user-1', now));
    await create.createBook(publish('book-2', 'user-2', now));

    await expect(photos.photoExists('book-1', 'book-1-cover')).resolves.toBe(
      true,
    );
    await expect(photos.photoExists('book-2', 'book-1-cover')).resolves.toBe(
      false,
    );
    await expect(photos.photoExists('book-1', 'ausente')).resolves.toBe(false);

    await prisma.book.update({
      where: { id: 'book-1' },
      data: { deletedAt: now },
    });
    await expect(photos.photoExists('book-1', 'book-1-cover')).resolves.toBe(
      false,
    );
  });

  it('apaga as formas e as fotos junto com o livro num apagamento físico', async () => {
    await create.createBook(publish('book-1', 'user-1', now));

    await prisma.book.delete({ where: { id: 'book-1' } });

    await expect(prisma.bookShareType.count()).resolves.toBe(0);
    await expect(prisma.bookPhoto.count()).resolves.toBe(0);
  });
});
