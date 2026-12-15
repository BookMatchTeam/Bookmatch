import { validateEnvironment } from '../../../../config/environment.js';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import { resetDatabase } from '../../../../../test/support/test-database.js';
import { SAO_PAULO } from '../../../testing/cities.js';
import { PrismaDeleteAccountGateway } from './prisma-delete-account.gateway.js';

const now = new Date('2026-12-14T10:00:00.000Z');

describe('PrismaDeleteAccountGateway (integração)', () => {
  let prisma: PrismaService;
  let gateway: PrismaDeleteAccountGateway;

  beforeAll(() => {
    prisma = new PrismaService(validateEnvironment(process.env));
    gateway = new PrismaDeleteAccountGateway(prisma);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  /** Conta com tudo o que a exclusão precisa apagar (excluir-conta RN-04). */
  async function storeAccount(id: string, googleSubject: string | null) {
    await prisma.user.create({
      data: {
        id,
        name: 'Ana Souza',
        email: `${id}@exemplo.com`,
        passwordHash: googleSubject === null ? '$argon2id$hash' : null,
        googleSubject,
        profilePhotoId: `${id}-foto`,
        bio: 'Leio de tudo.',
        cityId: SAO_PAULO.id,
        status: 'ACTIVE',
        createdAt: now,
        termsAcceptances: {
          create: { id: `${id}-terms`, termsVersion: '1', acceptedAt: now },
        },
        verificationCodes: {
          create: {
            id: `${id}-code`,
            purpose: 'EMAIL_VERIFICATION',
            codeHash: '0'.repeat(64),
            expiresAt: now,
            createdAt: now,
          },
        },
        genres: {
          create: [{ genreId: 'fantasia' }, { genreId: 'poesia' }],
        },
      },
    });

    for (const [suffix, deletedAt] of [
      ['livro-1', null],
      ['livro-2', now],
    ] as const) {
      await prisma.book.create({
        data: {
          id: `${id}-${suffix}`,
          ownerId: id,
          title: 'Macunaíma',
          author: 'Mário de Andrade',
          condition: 'GOOD',
          status: 'AVAILABLE',
          createdAt: now,
          deletedAt,
          shareTypes: { create: [{ shareType: 'TRADE' }] },
          photos: {
            create: [
              {
                id: `${id}-${suffix}-capa`,
                role: 'COVER',
                width: 10,
                height: 10,
                sizeBytes: 10,
                createdAt: now,
              },
            ],
          },
        },
      });
    }
  }

  async function countRowsOf(userId: string) {
    const bookFilter = { book: { ownerId: userId } };

    return {
      users: await prisma.user.count({ where: { id: userId } }),
      terms: await prisma.termsAcceptance.count({ where: { userId } }),
      codes: await prisma.verificationCode.count({ where: { userId } }),
      genres: await prisma.userGenre.count({ where: { userId } }),
      books: await prisma.book.count({ where: { ownerId: userId } }),
      shareTypes: await prisma.bookShareType.count({ where: bookFilter }),
      photos: await prisma.bookPhoto.count({ where: bookFilter }),
    };
  }

  it('apaga o usuário e tudo o que é dele, devolvendo todos os livros', async () => {
    await storeAccount('ana', null);
    await storeAccount('bia', 'google-bia');

    const deleted = await gateway.deleteAccount('ana');

    expect(deleted).toEqual({ bookIds: ['ana-livro-1', 'ana-livro-2'] });
    expect(await countRowsOf('ana')).toEqual({
      users: 0,
      terms: 0,
      codes: 0,
      genres: 0,
      books: 0,
      shareTypes: 0,
      photos: 0,
    });
  });

  /** Pedido aprovado com a conversa e as mensagens dos dois participantes. */
  async function storeApprovedLoan(
    id: string,
    bookId: string,
    requesterId: string,
    ownerId: string,
  ) {
    await prisma.loanRequest.create({
      data: {
        id,
        bookId,
        requesterId,
        status: 'APPROVED',
        loanDays: 30,
        approvedAt: now,
        createdAt: now,
        conversation: {
          create: {
            id: `${id}-conversa`,
            lastMessageAt: now,
            createdAt: now,
            participants: {
              create: [{ userId: requesterId }, { userId: ownerId }],
            },
            messages: {
              create: [
                {
                  id: `${id}-aprovado`,
                  kind: 'LOAN_APPROVED',
                  createdAt: now,
                },
                {
                  id: `${id}-oi`,
                  senderId: requesterId,
                  kind: 'TEXT',
                  body: 'Oi!',
                  createdAt: now,
                },
                {
                  id: `${id}-ola`,
                  senderId: ownerId,
                  kind: 'TEXT',
                  body: 'Olá!',
                  createdAt: now,
                },
              ],
            },
          },
        },
      },
    });
  }

  it('apaga os pedidos, conversas e mensagens da conta, feitos ou recebidos', async () => {
    await storeAccount('ana', null);
    await storeAccount('bia', 'google-bia');
    await storeApprovedLoan('ana-pede', 'bia-livro-1', 'ana', 'bia');
    await storeApprovedLoan('bia-pede', 'ana-livro-1', 'bia', 'ana');

    await expect(gateway.deleteAccount('ana')).resolves.toEqual({
      bookIds: ['ana-livro-1', 'ana-livro-2'],
    });

    expect(await prisma.loanRequest.count()).toBe(0);
    expect(await prisma.conversation.count()).toBe(0);
    expect(await prisma.conversationParticipant.count()).toBe(0);
    expect(await prisma.message.count()).toBe(0);
    expect(await countRowsOf('bia')).toMatchObject({ users: 1, books: 2 });
  });

  /** Curtida de troca de `likerId` em `bookId`, pendente ou já no match. */
  async function storeTradeLike(
    id: string,
    bookId: string,
    likerId: string,
    status: 'PENDING' | 'MATCHED',
  ) {
    await prisma.tradeLike.create({
      data: {
        id,
        bookId,
        likerId,
        status,
        matchedAt: status === 'MATCHED' ? now : null,
        createdAt: now,
      },
    });
  }

  it('apaga as curtidas de troca, os matches e as conversas da troca', async () => {
    await storeAccount('ana', null);
    await storeAccount('bia', 'google-bia');
    await storeAccount('carla', null);
    await storeTradeLike('ana-curte', 'bia-livro-1', 'ana', 'MATCHED');
    await storeTradeLike('bia-curte', 'ana-livro-1', 'bia', 'MATCHED');
    await storeTradeLike('carla-curte', 'ana-livro-1', 'carla', 'PENDING');
    await storeTradeLike('ana-pendente', 'carla-livro-1', 'ana', 'PENDING');
    await storeTradeLike('bia-curte-carla', 'carla-livro-1', 'bia', 'PENDING');
    await prisma.tradeMatch.create({
      data: {
        id: 'troca',
        firstLikeId: 'ana-curte',
        secondLikeId: 'bia-curte',
        createdAt: now,
        conversation: {
          create: {
            id: 'troca-conversa',
            lastMessageAt: now,
            createdAt: now,
            participants: {
              create: [{ userId: 'ana' }, { userId: 'bia' }],
            },
            messages: {
              create: [
                { id: 'troca-match', kind: 'TRADE_MATCHED', createdAt: now },
                {
                  id: 'troca-oi',
                  senderId: 'bia',
                  kind: 'TEXT',
                  body: 'Oi!',
                  createdAt: now,
                },
              ],
            },
          },
        },
      },
    });

    await gateway.deleteAccount('ana');

    expect(await prisma.tradeMatch.count()).toBe(0);
    expect(await prisma.conversation.count()).toBe(0);
    expect(await prisma.message.count()).toBe(0);
    const likes = await prisma.tradeLike.findMany({ select: { id: true } });
    expect(likes).toEqual([{ id: 'bia-curte-carla' }]);
  });

  it('preserva as outras contas, o catálogo de gêneros e as cidades', async () => {
    await storeAccount('ana', null);
    await storeAccount('bia', 'google-bia');
    const genres = await prisma.genre.count();

    await gateway.deleteAccount('ana');

    expect(await countRowsOf('bia')).toEqual({
      users: 1,
      terms: 1,
      codes: 1,
      genres: 2,
      books: 2,
      shareTypes: 2,
      photos: 2,
    });
    expect(await prisma.genre.count()).toBe(genres);
    expect(await prisma.city.count({ where: { id: SAO_PAULO.id } })).toBe(1);
  });

  it('apaga uma conta do Google e libera o vínculo para uma conta nova', async () => {
    await storeAccount('bia', 'google-bia');

    await expect(gateway.deleteAccount('bia')).resolves.toEqual({
      bookIds: ['bia-livro-1', 'bia-livro-2'],
    });
    expect(
      await prisma.user.count({ where: { googleSubject: 'google-bia' } }),
    ).toBe(0);
  });

  it('devolve null quando a conta não existe', async () => {
    await expect(gateway.deleteAccount('ninguem')).resolves.toBeNull();
  });
});
