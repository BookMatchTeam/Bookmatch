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
import type { RequestLoanGateway } from '../../application/usecases/request-loan/request-loan.gateway.js';
import type { ApproveLoanRequestGateway } from '../../application/usecases/approve-loan-request/approve-loan-request.gateway.js';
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
  status: string;
  deletedAt: Date | null;
  loanDays: number | null;
  shareTypes: { shareType: string }[];
}): LoanBook {
  return { ...book, shareTypes: book.shareTypes.map((x) => x.shareType) };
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
  async hasRequested(bookId: string, requesterId: string): Promise<boolean> {
    return (
      (await this.prisma.loanRequest.findUnique({
        where: { bookId_requesterId: { bookId, requesterId } },
        select: { id: true },
      })) !== null
    );
  }
  async findBook(bookId: string): Promise<LoanBook | null> {
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      include: { shareTypes: true },
    });
    return book ? loanBook(book) : null;
  }
  async createRequest(request: LoanRequest): Promise<void> {
    const props = request.snapshot;
    try {
      await this.prisma.$transaction(async (tx) => {
        // Serializa pedidos e aprovações do mesmo livro, sem alterar o anúncio.
        await tx.$queryRaw`SELECT id FROM books WHERE id = ${props.bookId} FOR UPDATE`;
        const book = await tx.book.findUnique({
          where: { id: props.bookId },
          include: { shareTypes: true },
        });
        if (!book) throw new LoanException('BOOK_NOT_AVAILABLE');
        const existing = await tx.loanRequest.findUnique({
          where: {
            bookId_requesterId: {
              bookId: props.bookId,
              requesterId: props.requesterId,
            },
          },
          select: { id: true },
        });
        if (existing) throw new LoanException('LOAN_ALREADY_REQUESTED');
        LoanRequest.request({
          id: props.id,
          requesterId: props.requesterId,
          book: loanBook(book),
          now: props.createdAt,
        });
        await tx.loanRequest.create({ data: props });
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
  async findApproval(requestId: string, ownerId: string) {
    const row = await this.prisma.loanRequest.findFirst({
      where: { id: requestId, book: { ownerId } },
      include: { book: { include: { shareTypes: true } } },
    });
    return row
      ? { request: LoanRequest.restore(row), book: loanBook(row.book) }
      : null;
  }
  async approveRequest(
    input: Parameters<ApproveLoanRequestGateway['approveRequest']>[0],
  ): Promise<void> {
    const props = input.request.snapshot;
    await this.prisma.$transaction(async (tx) => {
      const changed = await tx.book.updateMany({
        where: {
          id: props.bookId,
          ownerId: input.ownerId,
          status: 'AVAILABLE',
          deletedAt: null,
        },
        data: { status: 'LENT' },
      });
      if (changed.count !== 1)
        throw new LoanException('BOOK_NOT_AVAILABLE', 'conflict');
      // O prazo é o do anúncio no momento em que a escrita obtém o lock.
      const book = await tx.book.findUniqueOrThrow({
        where: { id: props.bookId },
      });
      if (book.loanDays === null)
        throw new LoanException('BOOK_NOT_AVAILABLE', 'conflict');
      const approved = await tx.loanRequest.updateMany({
        where: { id: props.id, status: 'PENDING' },
        data: {
          status: 'APPROVED',
          approvedAt: input.now,
          loanDays: book.loanDays,
        },
      });
      if (approved.count !== 1)
        throw new LoanException('LOAN_REQUEST_NOT_PENDING');
      await tx.loanRequest.updateMany({
        where: { bookId: props.bookId, status: 'PENDING' },
        data: { status: 'CLOSED', closedAt: input.now },
      });
      await tx.conversation.create({
        data: {
          id: input.conversationId,
          loanRequestId: props.id,
          createdAt: input.now,
          lastMessageAt: input.now,
          participants: {
            create: [
              { userId: input.ownerId, lastReadAt: input.now },
              { userId: props.requesterId, lastReadAt: null },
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
  async markSeen(userId: string, bookId: string, now: Date): Promise<boolean> {
    const book = await this.prisma.book.findFirst({
      where: { id: bookId, ownerId: userId, deletedAt: null },
      select: { id: true },
    });
    if (!book) return false;
    await this.prisma.loanRequest.updateMany({
      where: {
        bookId,
        status: 'PENDING',
        seenAt: null,
        createdAt: { lte: now },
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
