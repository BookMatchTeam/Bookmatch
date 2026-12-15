import { validateEnvironment } from '../../src/config/environment.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { resetDatabase } from '../support/test-database.js';
import { PrismaTradesGateway } from '../../src/trades/infra/persistence/prisma-trades.gateway.js';
import { PrismaChatGateway } from '../../src/chat/infra/persistence/prisma-chat.gateway.js';
import { PrismaListBookFeedGateway } from '../../src/books/infra/persistence/prisma/prisma-list-book-feed.gateway.js';
import { LikeTradeBookUseCase } from '../../src/trades/application/usecases/like-trade-book/like-trade-book.use-case.js';
import { DismissTradeLikeUseCase } from '../../src/trades/application/usecases/dismiss-trade-like/dismiss-trade-like.use-case.js';
import { GetTradeShelfUseCase } from '../../src/trades/application/usecases/get-trade-shelf/get-trade-shelf.use-case.js';
import { FixedClock } from '../../src/shared/testing/fixed-clock.js';
import { UuidV7IdGenerator } from '../../src/shared/infra/uuid-v7-id-generator.js';

const start = new Date('2026-12-14T15:00:00Z');
const clock = new FixedClock(start);
const ids = new UuidV7IdGenerator();

describe('Curtidas e match de troca (integração)', () => {
  let prisma: PrismaService;
  let trades: PrismaTradesGateway;
  let chat: PrismaChatGateway;
  let like: LikeTradeBookUseCase;
  let dismiss: DismissTradeLikeUseCase;
  let shelf: GetTradeShelfUseCase;

  beforeAll(() => {
    prisma = new PrismaService(validateEnvironment(process.env));
    trades = new PrismaTradesGateway(prisma);
    chat = new PrismaChatGateway(prisma);
    like = new LikeTradeBookUseCase(
      trades,
      { conversationOpened: () => undefined },
      ids,
      clock,
    );
    dismiss = new DismissTradeLikeUseCase(trades, clock);
    shelf = new GetTradeShelfUseCase(trades);
  });
  afterAll(async () => {
    await prisma.$disconnect();
  });

  async function book(
    id: string,
    ownerId: string,
    overrides: {
      shareTypes?: ('LOAN' | 'TRADE' | 'DONATION')[];
      status?: 'AVAILABLE' | 'PAUSED' | 'LENT';
    } = {},
  ) {
    clock.advance({ seconds: 1 });
    await prisma.book.create({
      data: {
        id,
        ownerId,
        title: id,
        author: 'Machado de Assis',
        condition: 'GOOD',
        loanDays: null,
        status: overrides.status ?? 'AVAILABLE',
        createdAt: clock.now(),
        shareTypes: {
          create: (overrides.shareTypes ?? ['TRADE']).map((shareType) => ({
            shareType,
          })),
        },
        photos: {
          create: {
            id: `${id}-cover`,
            role: 'COVER',
            width: 100,
            height: 100,
            sizeBytes: 100,
            createdAt: clock.now(),
          },
        },
      },
    });
  }

  beforeEach(async () => {
    await resetDatabase(prisma);
    clock.set(start);
    for (const id of ['bia', 'clara', 'rafael'])
      await prisma.user.create({
        data: {
          id,
          name: `${id[0].toUpperCase()}${id.slice(1)} Silva`,
          email: `${id}@test.com`,
          cityId: 3509502,
          status: 'ACTIVE',
          createdAt: start,
        },
      });
    await book('dom-casmurro', 'bia');
    await book('memorias', 'clara');
    await book('capitaes', 'clara', { shareTypes: ['LOAN', 'TRADE'] });
    await book('so-emprestimo', 'clara', { shareTypes: ['LOAN'] });
  });

  async function claraLikesDomCasmurro() {
    clock.advance({ minutes: 1 });
    return like.execute({ userId: 'clara', bookId: 'dom-casmurro' });
  }

  it('grava a curtida pendente, a mostra na aba Trocas e tira o livro do feed', async () => {
    const result = await claraLikesDomCasmurro();
    expect(result.match).toBeNull();
    expect(
      await prisma.tradeLike.findUniqueOrThrow({ where: { id: result.id } }),
    ).toMatchObject({ status: 'PENDING', likerId: 'clara' });

    const received = await trades.listReceived('bia');
    expect(received).toEqual([
      {
        id: result.id,
        createdAt: result.createdAt,
        book: {
          id: 'dom-casmurro',
          title: 'dom-casmurro',
          coverUrl: '/api/books/dom-casmurro/photos/dom-casmurro-cover',
        },
        liker: { id: 'clara', name: 'Clara Silva', photoUrl: null },
        likerTradeBookCount: 2,
      },
    ]);

    const feed = await new PrismaListBookFeedGateway(prisma).listFeedBooks({
      viewerId: 'clara',
      after: null,
      limit: 10,
    });
    expect(feed.map((item) => item.book.id)).not.toContain('dom-casmurro');
  });

  it('traduz curtidas duplicadas, inclusive simultâneas', async () => {
    const results = await Promise.allSettled([
      like.execute({ userId: 'clara', bookId: 'dom-casmurro' }),
      like.execute({ userId: 'clara', bookId: 'dom-casmurro' }),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.find((r) => r.status === 'rejected')).toMatchObject({
      reason: { code: 'TRADE_ALREADY_LIKED' },
    });
  });

  it('mostra a estante de troca de quem curtiu, do mais novo ao mais antigo', async () => {
    const result = await claraLikesDomCasmurro();
    const view = await shelf.execute({ userId: 'bia', likeId: result.id });
    expect(view.like.id).toBe(result.id);
    expect(view.items.map((item) => item.id)).toEqual(['capitaes', 'memorias']);
    expect(view.items[0]).toMatchObject({
      shareTypes: ['LOAN', 'TRADE'],
      owner: { id: 'clara', name: 'Clara Silva' },
      photos: [{ url: '/api/books/capitaes/photos/capitaes-cover' }],
    });
    await expect(
      shelf.execute({ userId: 'rafael', likeId: result.id }),
    ).rejects.toMatchObject({ code: 'TRADE_LIKE_NOT_FOUND' });
  });

  it('dá match ao responder a curtida, abre a conversa e mantém os livros disponíveis', async () => {
    const claraLike = await claraLikesDomCasmurro();
    clock.advance({ minutes: 5 });
    const result = await like.execute({
      userId: 'bia',
      bookId: 'memorias',
      replyToLikeId: claraLike.id,
    });

    expect(result.match).toEqual({
      conversationId: expect.any(String),
      partner: { id: 'clara', name: 'Clara Silva', photoUrl: null },
      myBook: {
        id: 'dom-casmurro',
        title: 'dom-casmurro',
        coverUrl: '/api/books/dom-casmurro/photos/dom-casmurro-cover',
      },
      partnerBook: {
        id: 'memorias',
        title: 'memorias',
        coverUrl: '/api/books/memorias/photos/memorias-cover',
      },
    });
    const likes = await prisma.tradeLike.findMany({ orderBy: { id: 'asc' } });
    expect(likes.map((x) => x.status)).toEqual(['MATCHED', 'MATCHED']);
    expect(await prisma.tradeMatch.count()).toBe(1);
    expect(
      (await prisma.book.findMany()).every((b) => b.status === 'AVAILABLE'),
    ).toBe(true);
    expect(await trades.listReceived('bia')).toEqual([]);

    const conversationId = result.match!.conversationId;
    const forClara = await chat.getConversation('clara', conversationId);
    expect(forClara).toMatchObject({
      type: 'TRADE',
      myRole: null,
      loan: null,
      partner: { id: 'bia' },
      trade: {
        myBook: { id: 'memorias' },
        partnerBook: { id: 'dom-casmurro' },
      },
      unreadCount: 1,
      messages: [{ kind: 'TRADE_MATCHED', text: null, fromMe: false }],
    });
    expect(await chat.getConversation('bia', conversationId)).toMatchObject({
      trade: {
        myBook: { id: 'dom-casmurro' },
        partnerBook: { id: 'memorias' },
      },
      unreadCount: 0,
    });
    expect(await chat.listConversations('clara')).toMatchObject([
      {
        id: conversationId,
        type: 'TRADE',
        book: { id: 'dom-casmurro' },
        lastMessage: { kind: 'TRADE_MATCHED' },
      },
    ]);
    expect(await chat.getConversation('rafael', conversationId)).toBeNull();
  });

  it('dá match pela home com a curtida pendente mais recente', async () => {
    await claraLikesDomCasmurro();
    clock.advance({ minutes: 5 });
    const result = await like.execute({ userId: 'bia', bookId: 'capitaes' });
    expect(result.match).toMatchObject({
      myBook: { id: 'dom-casmurro' },
      partnerBook: { id: 'capitaes' },
    });
  });

  it('não dá match sem curtida recíproca válida', async () => {
    const claraLike = await claraLikesDomCasmurro();
    await prisma.book.update({
      where: { id: 'dom-casmurro' },
      data: { status: 'PAUSED' },
    });
    const result = await like.execute({ userId: 'bia', bookId: 'memorias' });
    expect(result.match).toBeNull();
    await expect(
      like.execute({
        userId: 'bia',
        bookId: 'capitaes',
        replyToLikeId: claraLike.id,
      }),
    ).rejects.toMatchObject({ code: 'TRADE_LIKE_NOT_FOUND' });
    expect(
      await prisma.tradeLike.count({ where: { bookId: 'capitaes' } }),
    ).toBe(0);
  });

  it('recusa responder curtida dispensada ou de outra pessoa sem gravar nada', async () => {
    const claraLike = await claraLikesDomCasmurro();
    await expect(
      like.execute({
        userId: 'rafael',
        bookId: 'memorias',
        replyToLikeId: claraLike.id,
      }),
    ).rejects.toMatchObject({ code: 'TRADE_LIKE_NOT_FOUND' });

    await dismiss.execute({ userId: 'bia', likeId: claraLike.id });
    await expect(
      like.execute({
        userId: 'bia',
        bookId: 'memorias',
        replyToLikeId: claraLike.id,
      }),
    ).rejects.toMatchObject({ code: 'TRADE_LIKE_NOT_FOUND' });
    expect(await prisma.tradeLike.count()).toBe(1);
    expect(await prisma.conversation.count()).toBe(0);
  });

  it('dispensa só a curtida pendente recebida pelo dono', async () => {
    const claraLike = await claraLikesDomCasmurro();
    await expect(
      dismiss.execute({ userId: 'rafael', likeId: claraLike.id }),
    ).rejects.toMatchObject({ code: 'TRADE_LIKE_NOT_FOUND' });
    await dismiss.execute({ userId: 'bia', likeId: claraLike.id });
    expect(
      await prisma.tradeLike.findUniqueOrThrow({ where: { id: claraLike.id } }),
    ).toMatchObject({ status: 'DISMISSED', dismissedAt: clock.now() });
    expect(await trades.listReceived('bia')).toEqual([]);
    await expect(
      dismiss.execute({ userId: 'bia', likeId: claraLike.id }),
    ).rejects.toMatchObject({ code: 'TRADE_LIKE_NOT_FOUND' });
  });

  it('serializa curtidas simultâneas entre as mesmas pessoas e cria um só match', async () => {
    const [clara, bia] = await Promise.all([
      like.execute({ userId: 'clara', bookId: 'dom-casmurro' }),
      like.execute({ userId: 'bia', bookId: 'memorias' }),
    ]);
    expect([clara.match, bia.match].filter(Boolean)).toHaveLength(1);
    expect(await prisma.tradeMatch.count()).toBe(1);
    expect(await prisma.conversation.count()).toBe(1);
  });

  it('recusa livro sem troca, próprio ou indisponível', async () => {
    await expect(
      like.execute({ userId: 'bia', bookId: 'so-emprestimo' }),
    ).rejects.toMatchObject({ code: 'BOOK_NOT_FOR_TRADE' });
    await expect(
      like.execute({ userId: 'bia', bookId: 'dom-casmurro' }),
    ).rejects.toMatchObject({ code: 'CANNOT_LIKE_OWN_BOOK' });
    await book('pausado', 'clara', { status: 'PAUSED' });
    await expect(
      like.execute({ userId: 'bia', bookId: 'pausado' }),
    ).rejects.toMatchObject({ code: 'BOOK_NOT_AVAILABLE' });
  });
});
