import { validateEnvironment } from '../../src/config/environment.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { resetDatabase } from '../support/test-database.js';
import { PrismaLoansGateway } from '../../src/loans/infra/persistence/prisma-loans.gateway.js';
import { PrismaChatGateway } from '../../src/chat/infra/persistence/prisma-chat.gateway.js';
import { RequestLoanUseCase } from '../../src/loans/application/usecases/request-loan/request-loan.use-case.js';
import { ApproveLoanRequestUseCase } from '../../src/loans/application/usecases/approve-loan-request/approve-loan-request.use-case.js';
import { SendMessageUseCase } from '../../src/chat/application/usecases/send-message/send-message.use-case.js';
import { FixedClock } from '../../src/shared/testing/fixed-clock.js';
import { UuidV7IdGenerator } from '../../src/shared/infra/uuid-v7-id-generator.js';
import { PrismaListBookFeedGateway } from '../../src/books/infra/persistence/prisma/prisma-list-book-feed.gateway.js';

const clock = new FixedClock(new Date('2026-12-14T15:00:00Z'));
const ids = new UuidV7IdGenerator();
describe('Empréstimos e conversas (integração)', () => {
  let prisma: PrismaService;
  let loans: PrismaLoansGateway;
  let chat: PrismaChatGateway;
  let request: RequestLoanUseCase;
  let approve: ApproveLoanRequestUseCase;
  let send: SendMessageUseCase;
  beforeAll(() => {
    prisma = new PrismaService(validateEnvironment(process.env));
    loans = new PrismaLoansGateway(prisma);
    chat = new PrismaChatGateway(prisma);
    request = new RequestLoanUseCase(loans, ids, clock);
    approve = new ApproveLoanRequestUseCase(loans, ids, clock);
    send = new SendMessageUseCase(chat, ids, clock);
  });
  afterAll(async () => {
    await prisma.$disconnect();
  });
  beforeEach(async () => {
    await resetDatabase(prisma);
    clock.set(new Date('2026-12-14T15:00:00Z'));
    for (const id of ['owner', 'clara', 'rafael', 'joao'])
      await prisma.user.create({
        data: {
          id,
          name: id,
          email: `${id}@test.com`,
          cityId: id === 'rafael' ? 3552205 : 3509502,
          status: 'ACTIVE',
          createdAt: clock.now(),
          bio: id === 'clara' ? 'Gosto de ler' : null,
        },
      });
    await prisma.book.create({
      data: {
        id: 'book',
        ownerId: 'owner',
        title: 'Torto arado',
        author: 'Itamar Vieira Junior',
        condition: 'GOOD',
        loanDays: 30,
        status: 'AVAILABLE',
        createdAt: clock.now(),
        shareTypes: { create: [{ shareType: 'LOAN' }, { shareType: 'TRADE' }] },
        photos: {
          create: {
            id: 'cover',
            role: 'COVER',
            width: 100,
            height: 100,
            sizeBytes: 100,
            createdAt: clock.now(),
          },
        },
      },
    });
  });
  async function ask(userId = 'clara') {
    return request.execute({ userId, bookId: 'book' });
  }
  async function approved() {
    const loan = await ask();
    return approve.execute({ userId: 'owner', requestId: loan.id });
  }
  it('cria pedido, exclui do feed e traduz duplicatas inclusive simultâneas', async () => {
    const results = await Promise.allSettled([ask(), ask()]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.find((r) => r.status === 'rejected')).toMatchObject({
      reason: { code: 'LOAN_ALREADY_REQUESTED' },
    });
    const feed = new PrismaListBookFeedGateway(prisma);
    expect(
      await feed.listFeedBooks({ viewerId: 'clara', after: null, limit: 10 }),
    ).toEqual([]);
    expect(
      (
        await feed.listFeedBooks({ viewerId: 'joao', after: null, limit: 10 })
      ).map((x) => x.book.id),
    ).toEqual(['book']);
  });
  it('mantém o limite de um pedido por pessoa também depois de aprovado ou encerrado', async () => {
    const first = await ask();
    await ask('rafael');
    await approve.execute({ userId: 'owner', requestId: first.id });
    await expect(ask()).rejects.toMatchObject({
      code: 'LOAN_ALREADY_REQUESTED',
    });
    await expect(ask('rafael')).rejects.toMatchObject({
      code: 'LOAN_ALREADY_REQUESTED',
    });
  });
  it('aceita outra cidade e agrupa pedidos recentes, não vistos e perfis sem e-mail', async () => {
    await ask();
    clock.advance({ seconds: 1 });
    await ask('rafael');
    expect(await loans.listReceived('owner')).toMatchObject({
      newCount: 2,
      items: [
        {
          pendingCount: 2,
          latestRequesters: [{ id: 'rafael' }, { id: 'clara' }],
        },
      ],
    });
    const view = await loans.listBookRequests('owner', 'book');
    expect(view?.items[1].requester).toMatchObject({
      bio: 'Gosto de ler',
      city: { name: 'Campinas', uf: 'SP' },
      genres: [],
    });
    expect(view?.items[1].requester).not.toHaveProperty('email');
  });
  it('limita os avatares a quatro e ordena livros pelo pedido mais recente', async () => {
    for (let index = 0; index < 5; index++) {
      const id = `extra-${index}`;
      await prisma.user.create({
        data: {
          id,
          name: id,
          email: `${id}@test.com`,
          cityId: 3509502,
          status: 'ACTIVE',
          createdAt: clock.now(),
        },
      });
      clock.advance({ seconds: 1 });
      await ask(id);
    }
    await prisma.book.create({
      data: {
        id: 'book-2',
        ownerId: 'owner',
        title: 'Vidas secas',
        author: 'Graciliano Ramos',
        condition: 'GOOD',
        loanDays: 21,
        status: 'AVAILABLE',
        createdAt: clock.now(),
        shareTypes: { create: { shareType: 'LOAN' } },
      },
    });
    clock.advance({ seconds: 1 });
    await request.execute({ userId: 'clara', bookId: 'book-2' });
    const view = await loans.listReceived('owner');
    expect(view.items.map((item) => item.book.id)).toEqual(['book-2', 'book']);
    expect(view.items[1].latestRequesters.map((person) => person.id)).toEqual([
      'extra-4',
      'extra-3',
      'extra-2',
      'extra-1',
    ]);
    expect(view.items[1]).toMatchObject({ pendingCount: 5, newCount: 5 });
  });
  it('marca só pedidos existentes na abertura e preserva a primeira leitura', async () => {
    const first = await ask();
    const openedAt = clock.now();
    clock.advance({ seconds: 1 });
    await ask('rafael');
    expect(await loans.markSeen('owner', 'book', openedAt)).toBe(true);
    expect((await loans.listReceived('owner')).newCount).toBe(1);
    clock.advance({ seconds: 1 });
    await loans.markSeen('owner', 'book', clock.now());
    expect(
      (await prisma.loanRequest.findUniqueOrThrow({ where: { id: first.id } }))
        .seenAt,
    ).toEqual(openedAt);
  });
  it('restringe a lista e a leitura ao dono, inclusive livro removido', async () => {
    await ask();
    expect(await loans.listBookRequests('clara', 'book')).toBeNull();
    expect(await loans.markSeen('clara', 'book', clock.now())).toBe(false);
    await prisma.book.update({
      where: { id: 'book' },
      data: { deletedAt: clock.now() },
    });
    expect(await loans.listBookRequests('owner', 'book')).toBeNull();
    expect(await loans.markSeen('owner', 'book', clock.now())).toBe(false);
  });
  it('aprova em uma transação, fecha outros, fixa prazo e inicializa a conversa e os não lidos', async () => {
    const first = await ask();
    await ask('rafael');
    await ask('joao');
    const { conversationId } = await approve.execute({
      userId: 'owner',
      requestId: first.id,
    });
    expect(
      await prisma.book.findUnique({ where: { id: 'book' } }),
    ).toMatchObject({ status: 'LENT' });
    expect(
      await prisma.loanRequest.findMany({ orderBy: { requesterId: 'asc' } }),
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          requesterId: 'clara',
          status: 'APPROVED',
          loanDays: 30,
          approvedAt: clock.now(),
        }),
        expect.objectContaining({
          requesterId: 'rafael',
          status: 'CLOSED',
          closedAt: clock.now(),
        }),
        expect.objectContaining({ requesterId: 'joao', status: 'CLOSED' }),
      ]),
    );
    expect(await prisma.conversationParticipant.count()).toBe(2);
    expect(await prisma.message.count()).toBe(1);
    expect((await chat.listConversations('owner'))[0].unreadCount).toBe(0);
    expect((await chat.listConversations('clara'))[0].unreadCount).toBe(1);
    expect(await chat.getConversation('clara', conversationId)).toMatchObject({
      myRole: 'BORROWER',
      loan: { loanDays: 30 },
      messages: [{ kind: 'LOAN_APPROVED', text: null, fromMe: false }],
    });
    expect((await loans.listReceived('owner')).items).toEqual([]);
    expect((await loans.listBookRequests('owner', 'book'))?.items).toEqual([]);
    expect((await loans.listSent('clara')).items[0]).toMatchObject({
      status: 'APPROVED',
      conversationId,
    });
    expect((await loans.listSent('rafael')).items[0]).toMatchObject({
      status: 'CLOSED',
      conversationId: null,
    });
  });
  it('permite só uma aprovação concorrente', async () => {
    const a = await ask(),
      b = await ask('rafael');
    const results = await Promise.allSettled([
      approve.execute({ userId: 'owner', requestId: a.id }),
      approve.execute({ userId: 'owner', requestId: b.id }),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.find((r) => r.status === 'rejected')).toMatchObject({
      reason: {
        kind: 'conflict',
        code: expect.stringMatching(
          /BOOK_NOT_AVAILABLE|LOAN_REQUEST_NOT_PENDING/,
        ),
      },
    });
    expect(await prisma.conversation.count()).toBe(1);
    expect(
      await prisma.loanRequest.count({ where: { status: 'APPROVED' } }),
    ).toBe(1);
  });
  it('desfaz a aprovação inteira se a criação da conversa falhar', async () => {
    const a = await ask(),
      b = await ask('rafael');
    await approve.execute({ userId: 'owner', requestId: a.id });
    // Recoloca somente os estados para provocar uma violação real de unicidade na conversa.
    await prisma.book.update({
      where: { id: 'book' },
      data: { status: 'AVAILABLE' },
    });
    await prisma.loanRequest.updateMany({
      data: {
        status: 'PENDING',
        approvedAt: null,
        closedAt: null,
        loanDays: null,
      },
    });
    const found = await loans.findApproval(a.id, 'owner');
    found!.request.approve(found!.book, clock.now());
    await expect(
      loans.approveRequest({
        request: found!.request,
        ownerId: 'owner',
        conversationId: ids.generate(),
        messageId: ids.generate(),
        now: clock.now(),
      }),
    ).rejects.toBeDefined();
    expect(
      (await prisma.book.findUniqueOrThrow({ where: { id: 'book' } })).status,
    ).toBe('AVAILABLE');
    expect(
      await prisma.loanRequest.count({
        where: { id: { in: [a.id, b.id] }, status: 'PENDING' },
      }),
    ).toBe(2);
  });
  it('recusa aprovação de outra pessoa ou de livro pausado', async () => {
    const a = await ask();
    await expect(
      approve.execute({ userId: 'clara', requestId: a.id }),
    ).rejects.toMatchObject({ code: 'LOAN_REQUEST_NOT_FOUND' });
    await prisma.book.update({
      where: { id: 'book' },
      data: { status: 'PAUSED' },
    });
    await expect(
      approve.execute({ userId: 'owner', requestId: a.id }),
    ).rejects.toMatchObject({ code: 'BOOK_NOT_AVAILABLE', kind: 'conflict' });
  });
  it('isola participantes em todas as operações da conversa', async () => {
    const { conversationId } = await approved();
    expect(await chat.getConversation('joao', conversationId)).toBeNull();
    expect(await chat.markRead('joao', conversationId, clock.now())).toBe(
      false,
    );
    await expect(
      send.execute({ userId: 'joao', conversationId, text: 'Oi' }),
    ).rejects.toMatchObject({ code: 'CONVERSATION_NOT_FOUND' });
    expect(await prisma.message.count()).toBe(1);
  });
  it('envia texto normalizado e Unicode, lê mensagens e atualiza prévia e não lidos', async () => {
    const { conversationId } = await approved();
    await chat.markRead('clara', conversationId, clock.now());
    expect((await chat.listConversations('clara'))[0].unreadCount).toBe(0);
    clock.advance({ seconds: 1 });
    await send.execute({ userId: 'clara', conversationId, text: '  Oi  ' });
    expect((await chat.listConversations('owner'))[0]).toMatchObject({
      unreadCount: 1,
      lastMessage: { kind: 'TEXT', text: 'Oi', fromMe: false },
    });
    expect((await chat.listConversations('clara'))[0].unreadCount).toBe(0);
    clock.advance({ seconds: 1 });
    await send.execute({
      userId: 'owner',
      conversationId,
      text: '😀'.repeat(1000),
    });
    expect(
      (await chat.getConversation('clara', conversationId))?.messages,
    ).toHaveLength(3);
    expect((await chat.listConversations('clara'))[0].unreadCount).toBe(1);
  });
});
