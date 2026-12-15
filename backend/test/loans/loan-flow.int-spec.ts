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
    approve = new ApproveLoanRequestUseCase(
      loans,
      { conversationOpened: () => undefined },
      ids,
      clock,
    );
    send = new SendMessageUseCase(
      chat,
      { messageSent: () => undefined },
      ids,
      clock,
    );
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
  it('marca só os pedidos mostrados na abertura e preserva a primeira leitura (RN-18)', async () => {
    const first = await ask();
    const openedAt = clock.now();
    clock.advance({ seconds: 1 });
    // Chega depois que a tela carregou: não foi mostrado e continua novo.
    const late = await ask('rafael');
    expect(await loans.markSeen('owner', 'book', [first.id], openedAt)).toBe(
      true,
    );
    expect((await loans.listReceived('owner')).newCount).toBe(1);
    clock.advance({ seconds: 1 });
    await loans.markSeen('owner', 'book', [first.id, late.id], clock.now());
    expect(
      (await prisma.loanRequest.findUniqueOrThrow({ where: { id: first.id } }))
        .seenAt,
    ).toEqual(openedAt);
    expect((await loans.listReceived('owner')).newCount).toBe(0);
  });
  it('ignora IDs de outro livro ou de pedidos que já não estão pendentes (RN-18)', async () => {
    await prisma.book.create({
      data: {
        id: 'other-book',
        ownerId: 'rafael',
        title: 'Vidas secas',
        author: 'Graciliano Ramos',
        condition: 'GOOD',
        loanDays: 15,
        status: 'AVAILABLE',
        createdAt: clock.now(),
        shareTypes: { create: [{ shareType: 'LOAN' }] },
      },
    });
    const elsewhere = await request.execute({
      userId: 'clara',
      bookId: 'other-book',
    });
    const mine = await ask('joao');
    expect(
      await loans.markSeen('owner', 'book', [elsewhere.id, mine.id], clock.now()),
    ).toBe(true);
    expect(
      (await prisma.loanRequest.findUniqueOrThrow({ where: { id: elsewhere.id } }))
        .seenAt,
    ).toBeNull();
    expect(await loans.markSeen('owner', 'book', [], clock.now())).toBe(true);
  });
  it('restringe a lista e a leitura ao dono, inclusive livro removido', async () => {
    await ask();
    expect(await loans.listBookRequests('clara', 'book')).toBeNull();
    expect(await loans.markSeen('clara', 'book', [], clock.now())).toBe(false);
    await prisma.book.update({
      where: { id: 'book' },
      data: { deletedAt: clock.now() },
    });
    expect(await loans.listBookRequests('owner', 'book')).toBeNull();
    expect(await loans.markSeen('owner', 'book', [], clock.now())).toBe(false);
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
    // A conversa do pedido já existe: a nova aprovação viola a unicidade.
    await expect(
      approve.execute({ userId: 'owner', requestId: a.id }),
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
  it('aceita mensagens simultâneas na mesma conversa sem erro de trava', async () => {
    const { conversationId } = await approved();
    clock.advance({ seconds: 1 });
    const results = await Promise.allSettled(
      Array.from({ length: 6 }, (_, index) =>
        send.execute({
          userId: index % 2 === 0 ? 'clara' : 'owner',
          conversationId,
          text: `Mensagem ${index}`,
        }),
      ),
    );
    expect(results.filter((r) => r.status === 'rejected')).toEqual([]);
    expect(await prisma.message.count({ where: { conversationId } })).toBe(7);
  });
  it('lista várias conversas pela última mensagem, com prévia e não lidas de cada uma', async () => {
    await prisma.book.create({
      data: {
        id: 'second-book',
        ownerId: 'owner',
        title: 'Vidas secas',
        author: 'Graciliano Ramos',
        condition: 'GOOD',
        loanDays: 15,
        status: 'AVAILABLE',
        createdAt: clock.now(),
        shareTypes: { create: [{ shareType: 'LOAN' }] },
      },
    });
    const first = await approved();
    clock.advance({ minutes: 1 });
    const pending = await request.execute({
      userId: 'rafael',
      bookId: 'second-book',
    });
    const second = await approve.execute({
      userId: 'owner',
      requestId: pending.id,
    });
    clock.advance({ minutes: 1 });
    await send.execute({
      userId: 'clara',
      conversationId: first.conversationId,
      text: 'Posso buscar sábado?',
    });
    clock.advance({ minutes: 1 });
    await send.execute({
      userId: 'clara',
      conversationId: first.conversationId,
      text: 'De manhã',
    });

    const owner = await chat.listConversations('owner');
    expect(owner.map((c) => c.id)).toEqual([
      first.conversationId,
      second.conversationId,
    ]);
    expect(owner[0]).toMatchObject({
      partner: { id: 'clara' },
      book: { title: 'Torto arado', coverUrl: '/api/books/book/photos/cover' },
      unreadCount: 2,
      lastMessage: { kind: 'TEXT', text: 'De manhã', fromMe: false },
    });
    expect(owner[1]).toMatchObject({
      partner: { id: 'rafael' },
      book: { title: 'Vidas secas' },
      unreadCount: 0,
      lastMessage: { kind: 'LOAN_APPROVED', text: null, fromMe: false },
    });
    expect(await chat.listConversations('rafael')).toEqual([
      expect.objectContaining({ id: second.conversationId, unreadCount: 1 }),
    ]);
    expect(await chat.listConversations('joao')).toEqual([]);
  });
  it('recusa pedido de livro que acabou de ser emprestado (RN-22)', async () => {
    await approved();
    await expect(ask('rafael')).rejects.toMatchObject({
      code: 'BOOK_NOT_AVAILABLE',
    });
  });
});
