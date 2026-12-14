import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import {
  LoanRequest,
  type LoanBook,
} from '../../application/entities/loan-request.entity.js';
import { LoanException } from '../../application/exceptions/loan.exception.js';
import type {
  BookLoansView,
  LoanBookView,
  ReceivedLoansView,
  RequesterView,
  SentLoansView,
} from '../../application/gateways/loan-views.js';
import type {
  RequestLoanGateway,
  RequestLoanSnapshot,
} from '../../application/usecases/request-loan/request-loan.gateway.js';
import type {
  ApprovalSnapshot,
  ApproveLoanRequestGateway,
} from '../../application/usecases/approve-loan-request/approve-loan-request.gateway.js';
import type { ListReceivedLoanRequestsGateway } from '../../application/usecases/list-received-loan-requests/list-received-loan-requests.gateway.js';
import type { ListBookLoanRequestsGateway } from '../../application/usecases/list-book-loan-requests/list-book-loan-requests.gateway.js';
import type { ListSentLoanRequestsGateway } from '../../application/usecases/list-sent-loan-requests/list-sent-loan-requests.gateway.js';
import type { MarkLoanRequestsAsSeenGateway } from '../../application/usecases/mark-loan-requests-as-seen/mark-loan-requests-as-seen.gateway.js';

const bookInclude = {
  shareTypes: true,
  photos: { where: { role: 'COVER' as const } },
} satisfies Prisma.BookInclude;
function bookView(book: {
  id: string;
  title: string;
  loanDays: number | null;
  photos: { id: string }[];
}): LoanBookView {
  return {
    id: book.id,
    title: book.title,
    loanDays: book.loanDays,
    coverUrl: book.photos[0]
      ? `/api/books/${book.id}/photos/${book.photos[0].id}`
      : '',
  };
}
function requesterView(user: {
  id: string;
  name: string;
  profilePhotoId: string | null;
}): RequesterView {
  return {
    id: user.id,
    name: user.name,
    photoUrl: user.profilePhotoId
      ? `/api/users/${user.id}/profile-photo/${user.profilePhotoId}`
      : null,
  };
}
function loanBook(book: {
  id: string;
  ownerId: string;
  status: LoanBook['status'];
  deletedAt: Date | null;
  loanDays: number | null;
  shareTypes: { shareType: LoanBook['shareTypes'][number] }[];
}): LoanBook {
  return {
    id: book.id,
    ownerId: book.ownerId,
    status: book.status,
    deletedAt: book.deletedAt,
    loanDays: book.loanDays,
    shareTypes: book.shareTypes.map((x) => x.shareType),
  };
}

/** Contratos de tabelas entre loans, books, auth e chat: ADR-012. */
@Injectable()
export class PrismaLoansGateway
  implements
    RequestLoanGateway,
    ApproveLoanRequestGateway,
    ListReceivedLoanRequestsGateway,
    ListBookLoanRequestsGateway,
    ListSentLoanRequestsGateway,
    MarkLoanRequestsAsSeenGateway
{
  constructor(private readonly prisma: PrismaService) {}
  async requestWithLockedBook(
    bookId: string,
    requesterId: string,
    decide: (snapshot: RequestLoanSnapshot) => LoanRequest,
  ): Promise<LoanRequest> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // Serializa pedidos e aprovações do mesmo livro (ADR-012). A trava é o
        // primeiro comando da transação (veja `approveWithLockedBook`).
        await tx.$queryRaw`SELECT id FROM books WHERE id = ${bookId} FOR UPDATE`;
        const book = await tx.book.findUnique({
          where: { id: bookId },
          include: { shareTypes: true },
        });
        const existing = await tx.loanRequest.findUnique({
          where: { bookId_requesterId: { bookId, requesterId } },
          select: { id: true },
        });
        const request = decide({
          book: book ? loanBook(book) : null,
          alreadyRequested: existing !== null,
        });
        await tx.loanRequest.create({ data: request.snapshot });
        return request;
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      )
        throw new LoanException('LOAN_ALREADY_REQUESTED');
      throw error;
    }
  }

  async approveWithLockedBook(
    input: Parameters<ApproveLoanRequestGateway['approveWithLockedBook']>[0],
    decide: (snapshot: ApprovalSnapshot | null) => LoanRequest,
  ): Promise<void> {
    // O livro de um pedido nunca muda: pode ser lido antes da transação.
    const target = await this.prisma.loanRequest.findFirst({
      where: { id: input.requestId, book: { ownerId: input.ownerId } },
      select: { bookId: true },
    });
    await this.prisma.$transaction(async (tx) => {
      // Só o livro é travado, e como primeiro comando da transação: com o
      // snapshot isolation do MariaDB, travar depois de uma leitura comum
      // falha (erro 1020) se outra aprovação mudou o livro nesse meio-tempo,
      // e travar também o pedido criaria deadlock com a aprovação que encerra
      // os outros pedidos.
      const locked = target
        ? await tx.$queryRaw<{ id: string }[]>`
            SELECT id FROM books
            WHERE id = ${target.bookId} AND owner_id = ${input.ownerId}
            FOR UPDATE`
        : [];
      // Lido depois da trava: outra aprovação do livro pode ter terminado.
      const row =
        locked.length > 0
          ? await tx.loanRequest.findUniqueOrThrow({
              where: { id: input.requestId },
              include: { book: { include: { shareTypes: true } } },
            })
          : null;
      const approved = decide(
        row
          ? { request: LoanRequest.restore(row), book: loanBook(row.book) }
          : null,
      ).snapshot;

      // Guardas da RN-24: só gravam a partir dos estados esperados.
      const lent = await tx.book.updateMany({
        where: {
          id: approved.bookId,
          ownerId: input.ownerId,
          status: 'AVAILABLE',
          deletedAt: null,
        },
        data: { status: 'LENT' },
      });
      if (lent.count !== 1)
        throw new LoanException('BOOK_NOT_AVAILABLE', 'conflict');
      const updated = await tx.loanRequest.updateMany({
        where: { id: approved.id, status: 'PENDING' },
        data: {
          status: approved.status,
          approvedAt: approved.approvedAt,
          loanDays: approved.loanDays,
        },
      });
      if (updated.count !== 1)
        throw new LoanException('LOAN_REQUEST_NOT_PENDING');
      await tx.loanRequest.updateMany({
        where: { bookId: approved.bookId, status: 'PENDING' },
        data: { status: 'CLOSED', closedAt: input.now },
      });
      await tx.conversation.create({
        data: {
          id: input.conversationId,
          loanRequestId: approved.id,
          createdAt: input.now,
          lastMessageAt: input.now,
          participants: {
            create: [
              { userId: input.ownerId, lastReadAt: input.now },
              { userId: approved.requesterId, lastReadAt: null },
            ],
          },
          messages: {
            create: {
              id: input.messageId,
              kind: 'LOAN_APPROVED',
              senderId: null,
              body: null,
              createdAt: input.now,
            },
          },
        },
      });
    });
  }
  async listReceived(userId: string): Promise<ReceivedLoansView> {
    const rows = await this.prisma.loanRequest.findMany({
      where: { status: 'PENDING', book: { ownerId: userId, deletedAt: null } },
      include: { book: { include: bookInclude }, requester: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    const groups = new Map<string, ReceivedLoansView['items'][number]>();
    let newCount = 0;
    for (const row of rows) {
      let group = groups.get(row.bookId);
      if (!group) {
        group = {
          book: bookView(row.book),
          pendingCount: 0,
          newCount: 0,
          latestRequesters: [],
        };
        groups.set(row.bookId, group);
      }
      group.pendingCount++;
      if (!row.seenAt) {
        group.newCount++;
        newCount++;
      }
      if (group.latestRequesters.length < 4)
        group.latestRequesters.push(requesterView(row.requester));
    }
    return { newCount, items: [...groups.values()] };
  }
  async listBookRequests(
    userId: string,
    bookId: string,
  ): Promise<BookLoansView | null> {
    const book = await this.prisma.book.findFirst({
      where: { id: bookId, ownerId: userId, deletedAt: null },
      include: bookInclude,
    });
    if (!book) return null;
    const rows = await this.prisma.loanRequest.findMany({
      where: { bookId, status: 'PENDING' },
      include: {
        requester: {
          include: {
            city: { include: { state: true } },
            genres: {
              include: { genre: true },
              orderBy: { genre: { name: 'asc' } },
            },
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return {
      book: bookView(book),
      items: rows.map((row) => ({
        id: row.id,
        createdAt: row.createdAt.toISOString(),
        seen: row.seenAt !== null,
        requester: {
          ...requesterView(row.requester),
          memberSince: row.requester.createdAt.toISOString(),
          city: {
            name: row.requester.city.name,
            uf: row.requester.city.state.uf,
          },
          bio: row.requester.bio,
          genres: row.requester.genres.map((x) => ({
            id: x.genre.id,
            name: x.genre.name,
          })),
        },
      })),
    };
  }
  async markSeen(
    userId: string,
    bookId: string,
    requestIds: readonly string[],
    now: Date,
  ): Promise<boolean> {
    const book = await this.prisma.book.findFirst({
      where: { id: bookId, ownerId: userId, deletedAt: null },
      select: { id: true },
    });
    if (!book) return false;
    if (requestIds.length > 0)
      await this.prisma.loanRequest.updateMany({
        where: {
          id: { in: [...requestIds] },
          bookId,
          status: 'PENDING',
          seenAt: null,
        },
        data: { seenAt: now },
      });
    return true;
  }
  async listSent(userId: string): Promise<SentLoansView> {
    const rows = await this.prisma.loanRequest.findMany({
      where: { requesterId: userId },
      include: {
        book: { include: { ...bookInclude, owner: true } },
        conversation: true,
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return {
      items: rows.map((row) => ({
        id: row.id,
        status: row.status,
        createdAt: row.createdAt.toISOString(),
        book: {
          ...bookView(row.book),
          loanDays:
            row.status === 'APPROVED' ? row.loanDays : row.book.loanDays,
        },
        owner: { id: row.book.owner.id, name: row.book.owner.name },
        conversationId: row.conversation?.id ?? null,
      })),
    };
  }
}
