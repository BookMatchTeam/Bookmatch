import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import type {
  FeedBook,
  FeedQuery,
  ListBookFeedGateway,
} from '../../../application/usecases/list-book-feed/list-book-feed.gateway.js';
import { BOOK_INCLUDE, toBook } from './prisma-books.mapper.js';

/**
 * Lê `users.city_id` e `users.name` direto da tabela `users`, que é o contrato
 * com o domínio `auth` (ADR-010).
 */
@Injectable()
export class PrismaListBookFeedGateway implements ListBookFeedGateway {
  constructor(private readonly prisma: PrismaService) {}

  async listFeedBooks({
    viewerId,
    after,
    limit,
  }: FeedQuery): Promise<FeedBook[]> {
    // A cidade atual, e não a do momento do login (RN-04).
    const viewer = await this.prisma.user.findUnique({
      where: { id: viewerId },
      select: { cityId: true },
    });

    if (viewer === null) {
      return [];
    }

    const rows = await this.prisma.book.findMany({
      where: {
        owner: { cityId: viewer.cityId },
        ownerId: { not: viewerId },
        status: 'AVAILABLE',
        deletedAt: null,
        loanRequests: { none: { requesterId: viewerId } },
        // Livros já curtidos para troca saem do feed (match-troca RN-07).
        tradeLikes: { none: { likerId: viewerId } },
        ...(after === null
          ? {}
          : {
              OR: [
                { createdAt: { lt: after.createdAt } },
                { createdAt: after.createdAt, id: { lt: after.bookId } },
              ],
            }),
      },
      include: { ...BOOK_INCLUDE, owner: { select: { name: true } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit,
    });

    return rows.map((row) => ({
      book: toBook(row),
      ownerName: row.owner.name,
    }));
  }
}
