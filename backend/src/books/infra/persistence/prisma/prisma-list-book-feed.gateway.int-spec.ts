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
import { PrismaListBookFeedGateway } from './prisma-list-book-feed.gateway.js';

// Códigos do IBGE, das tabelas de referência populadas pela migration.
const CAMPINAS_SP = 3509502;
const SOROCABA_SP = 3552205;
const BOM_JESUS_RS = 4302303;
const BOM_JESUS_PI = 2201903;

function at(minute: number): Date {
  return new Date(Date.UTC(2026, 11, 14, 10, minute));
}

function publish(id: string, ownerId: string, createdAt: Date): Book {
  return Book.publish({
    id,
    ownerId,
    title: BookTitle.create('Macunaíma'),
    author: BookAuthor.create('Mário de Andrade'),
    condition: BookCondition.create('GOOD'),
    sharing: Sharing.create(['LOAN', 'TRADE'], 21),
    photos: (['PAGES', 'COVER'] as const).map((role) =>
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

describe('PrismaListBookFeedGateway (integração)', () => {
  let prisma: PrismaService;
  let create: PrismaCreateBookGateway;
  let feed: PrismaListBookFeedGateway;

  async function addUser(id: string, name: string, cityId: number) {
    await prisma.user.create({
      data: {
        id,
        name,
        email: `${id}@exemplo.com`,
        passwordHash: '$argon2id$hash',
        cityId,
        status: 'ACTIVE',
        createdAt: at(0),
      },
    });
  }

  async function feedIds(viewerId: string, limit = 50) {
    const books = await feed.listFeedBooks({ viewerId, after: null, limit });

    return books.map(({ book }) => book.id);
  }

  beforeAll(() => {
    prisma = new PrismaService(validateEnvironment(process.env));
    create = new PrismaCreateBookGateway(prisma);
    feed = new PrismaListBookFeedGateway(prisma);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    await addUser('ana', 'Ana Souza', CAMPINAS_SP);
    await addUser('bruno', 'Bruno Lima', CAMPINAS_SP);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('lê os livros de outras pessoas da mesma cidade, com o nome do dono e as fotos (CA-01)', async () => {
    await create.createBook(publish('book-1', 'ana', at(1)));

    const [item] = await feed.listFeedBooks({
      viewerId: 'bruno',
      after: null,
      limit: 10,
    });

    expect(item.ownerName).toBe('Ana Souza');
    expect(item.book.ownerId).toBe('ana');
    expect(item.book.sharing.types).toEqual(['LOAN', 'TRADE']);
    expect(item.book.photos.map((photo) => photo.role)).toEqual([
      'COVER',
      'PAGES',
    ]);
  });

  it('separa cidades de mesmo nome em estados diferentes (CA-02)', async () => {
    await addUser('carla', 'Carla', BOM_JESUS_RS);
    await addUser('davi', 'Davi', BOM_JESUS_PI);
    await create.createBook(publish('book-rs', 'carla', at(1)));

    await expect(feedIds('davi')).resolves.toEqual([]);
  });

  it('deixa de fora os livros do próprio usuário (CA-03)', async () => {
    await create.createBook(publish('mine', 'ana', at(1)));

    await expect(feedIds('ana')).resolves.toEqual([]);
  });

  it('deixa de fora livros pausados e removidos (CA-04)', async () => {
    await create.createBook(publish('paused', 'ana', at(1)));
    await create.createBook(publish('removed', 'ana', at(2)));
    await create.createBook(publish('available', 'ana', at(3)));
    await prisma.book.update({
      where: { id: 'paused' },
      data: { status: 'PAUSED' },
    });
    await prisma.book.update({
      where: { id: 'removed' },
      data: { deletedAt: at(4) },
    });

    await expect(feedIds('bruno')).resolves.toEqual(['available']);
  });

  it('usa a cidade gravada no banco no momento da consulta (CA-05)', async () => {
    await addUser('carla', 'Carla', SOROCABA_SP);
    await create.createBook(publish('book-campinas', 'ana', at(1)));
    await create.createBook(publish('book-sorocaba', 'carla', at(2)));
    await prisma.user.update({
      where: { id: 'bruno' },
      data: { cityId: SOROCABA_SP },
    });

    await expect(feedIds('bruno')).resolves.toEqual(['book-sorocaba']);
  });

  it('ordena do mais novo para o mais antigo, desempatando pelo id (CA-06, CA-07)', async () => {
    await create.createBook(publish('a', 'ana', at(1)));
    await create.createBook(publish('c', 'ana', at(5)));
    await create.createBook(publish('b', 'ana', at(3)));
    await create.createBook(publish('d', 'ana', at(3)));

    await expect(feedIds('bruno')).resolves.toEqual(['c', 'd', 'b', 'a']);
  });

  it('começa depois da posição informada e respeita o limite (RN-06, RN-07)', async () => {
    await create.createBook(publish('a', 'ana', at(1)));
    await create.createBook(publish('b', 'ana', at(3)));
    await create.createBook(publish('d', 'ana', at(3)));
    await create.createBook(publish('e', 'ana', at(4)));

    const books = await feed.listFeedBooks({
      viewerId: 'bruno',
      after: { createdAt: at(3), bookId: 'd' },
      limit: 1,
    });

    expect(books.map(({ book }) => book.id)).toEqual(['b']);
  });

  it('devolve lista vazia quando o usuário da sessão não existe', async () => {
    await create.createBook(publish('book-1', 'ana', at(1)));

    await expect(feedIds('apagado')).resolves.toEqual([]);
  });
});
