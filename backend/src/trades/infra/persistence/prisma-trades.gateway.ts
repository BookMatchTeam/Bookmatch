import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import {
  TradeLike,
  type TradeBook,
} from '../../application/entities/trade-like.entity.js';
import { TradeException } from '../../application/exceptions/trade.exception.js';
import type {
  ReceivedTradeLikeView,
  ShelfBookView,
  TradeBookView,
  TradeMatchView,
  TradePersonView,
} from '../../application/gateways/trade-views.js';
import type { DismissTradeLikeGateway } from '../../application/usecases/dismiss-trade-like/dismiss-trade-like.gateway.js';
import type { GetTradeShelfGateway } from '../../application/usecases/get-trade-shelf/get-trade-shelf.gateway.js';
import type { GetTradeShelfOutput } from '../../application/usecases/get-trade-shelf/get-trade-shelf.output.js';
import type { LikeTradeBookGateway } from '../../application/usecases/like-trade-book/like-trade-book.gateway.js';
import type { ListReceivedTradeLikesGateway } from '../../application/usecases/list-received-trade-likes/list-received-trade-likes.gateway.js';

type Tx = Prisma.TransactionClient;

const PHOTO_ORDER = ['COVER', 'PAGES', 'DETAIL'];
const SHARE_TYPE_ORDER = ['LOAN', 'TRADE', 'DONATION'];

/** Livro que ainda pode ser trocado: disponível, não removido e com troca. */
const tradeableBook = {
  status: 'AVAILABLE',
  deletedAt: null,
  shareTypes: { some: { shareType: 'TRADE' } },
} satisfies Prisma.BookWhereInput;

const coverInclude = {
  photos: { where: { role: 'COVER' as const } },
} satisfies Prisma.BookInclude;

function tradeBook(book: {
  id: string;
  ownerId: string;
  status: string;
  deletedAt: Date | null;
  shareTypes: { shareType: string }[];
}): TradeBook {
  return {
    id: book.id,
    ownerId: book.ownerId,
    status: book.status,
    deletedAt: book.deletedAt,
    shareTypes: book.shareTypes.map((x) => x.shareType),
  };
}
function bookView(book: {
  id: string;
  title: string;
  photos: { id: string }[];
}): TradeBookView {
  return {
    id: book.id,
    title: book.title,
    coverUrl: book.photos[0]
      ? `/api/books/${book.id}/photos/${book.photos[0].id}`
      : '',
  };
}
function personView(user: {
  id: string;
  name: string;
  profilePhotoId: string | null;
}): TradePersonView {
  return {
    id: user.id,
    name: user.name,
    photoUrl: user.profilePhotoId
      ? `/api/users/${user.id}/profile-photo/${user.profilePhotoId}`
      : null,
  };
}
function shelfBookView(book: {
  id: string;
  title: string;
  author: string;
  condition: string;
  loanDays: number | null;
  createdAt: Date;
  shareTypes: { shareType: string }[];
  photos: { id: string; role: string; width: number; height: number }[];
  owner: { id: string; name: string };
}): ShelfBookView {
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    condition: book.condition,
    shareTypes: book.shareTypes
      .map((x) => x.shareType)
      .sort(
        (a, b) => SHARE_TYPE_ORDER.indexOf(a) - SHARE_TYPE_ORDER.indexOf(b),
      ),
    loanDays: book.loanDays,
    photos: [...book.photos]
      .sort((a, b) => PHOTO_ORDER.indexOf(a.role) - PHOTO_ORDER.indexOf(b.role))
      .map((photo) => ({
        id: photo.id,
        role: photo.role,
        width: photo.width,
        height: photo.height,
        url: `/api/books/${book.id}/photos/${photo.id}`,
      })),
    owner: { id: book.owner.id, name: book.owner.name },
    createdAt: book.createdAt.toISOString(),
  };
}

/**
 * Livros de troca de `likerId` que `viewerId` ainda pode curtir (RN-18): os
 * que ele já curtiu, em qualquer status, ficam de fora.
 */
function likerShelfWhere(
  likerId: string,
  viewerId: string,
): Prisma.BookWhereInput {
  return {
    ...tradeableBook,
    ownerId: likerId,
    tradeLikes: { none: { likerId: viewerId } },
  };
}

/** Contratos de tabelas entre trades, books, auth e chat: ADR-016. */
@Injectable()
export class PrismaTradesGateway
  implements
    LikeTradeBookGateway,
    ListReceivedTradeLikesGateway,
    GetTradeShelfGateway,
    DismissTradeLikeGateway
{
  constructor(private readonly prisma: PrismaService) {}

  async findBook(bookId: string): Promise<TradeBook | null> {
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      include: { shareTypes: true },
    });
    return book ? tradeBook(book) : null;
  }

  async hasLiked(bookId: string, likerId: string): Promise<boolean> {
    return (
      (await this.prisma.tradeLike.findUnique({
        where: { bookId_likerId: { bookId, likerId } },
        select: { id: true },
      })) !== null
    );
  }

  async saveLike(
    input: Parameters<LikeTradeBookGateway['saveLike']>[0],
  ): Promise<TradeMatchView | null> {
    const props = input.like.snapshot;
    try {
      // O dono de um anúncio não muda: dá para lê-lo antes da transação.
      const owner = await this.prisma.book.findUnique({
        where: { id: props.bookId },
        select: { ownerId: true },
      });
      if (!owner) throw new TradeException('BOOK_NOT_AVAILABLE');
      return await this.prisma.$transaction(async (tx) => {
        // Serializa as curtidas entre as mesmas duas pessoas (RN-11). O lock
        // vem antes de qualquer leitura comum, para que a segunda transação
        // tire o seu snapshot depois da primeira e enxergue a curtida dela.
        const pair = [props.likerId, owner.ownerId].sort();
        await tx.$queryRaw`SELECT id FROM users WHERE id IN (${pair[0]}, ${pair[1]}) ORDER BY id FOR UPDATE`;
        const book = await tx.book.findUnique({
          where: { id: props.bookId },
          include: { shareTypes: true },
        });
        if (!book) throw new TradeException('BOOK_NOT_AVAILABLE');
        const like = TradeLike.like({
          id: props.id,
          likerId: props.likerId,
          book: tradeBook(book),
          now: props.createdAt,
        });
        const existing = await tx.tradeLike.findUnique({
          where: {
            bookId_likerId: { bookId: props.bookId, likerId: props.likerId },
          },
          select: { id: true },
        });
        if (existing) throw new TradeException('TRADE_ALREADY_LIKED');

        const reciprocal = await this.findReciprocal(
          tx,
          input.replyToLikeId,
          props.likerId,
          book.ownerId,
        );
        if (!reciprocal) {
          await tx.tradeLike.create({ data: like.snapshot });
          return null;
        }
        const other = TradeLike.restore(reciprocal);
        like.matchWith(
          other,
          tradeBook(reciprocal.book),
          book.ownerId,
          input.now,
        );
        return this.createMatch(tx, { ...input, like, reciprocal: other });
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      )
        throw new TradeException('TRADE_ALREADY_LIKED');
      throw error;
    }
  }

  /**
   * A curtida respondida (RN-09) ou, sem ela, a curtida pendente mais
   * recente do dono do livro em um livro de troca de quem curte (RN-10).
   */
  private async findReciprocal(
    tx: Tx,
    replyToLikeId: string | null,
    likerId: string,
    likedBookOwnerId: string,
  ) {
    const include = { book: { include: { shareTypes: true } } };
    if (replyToLikeId) {
      const row = await tx.tradeLike.findUnique({
        where: { id: replyToLikeId },
        include,
      });
      // A entidade decide se a curtida respondida ainda vale (RN-09).
      if (!row) throw new TradeException('TRADE_LIKE_NOT_FOUND');
      return row;
    }
    return tx.tradeLike.findFirst({
      where: {
        likerId: likedBookOwnerId,
        status: 'PENDING',
        book: { ...tradeableBook, ownerId: likerId },
      },
      include,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }

  private async createMatch(
    tx: Tx,
    input: Parameters<LikeTradeBookGateway['saveLike']>[0] & {
      like: TradeLike;
      reciprocal: TradeLike;
    },
  ): Promise<TradeMatchView> {
    const mine = input.like.snapshot;
    const other = input.reciprocal.snapshot;
    const changed = await tx.tradeLike.updateMany({
      where: { id: other.id, status: 'PENDING' },
      data: { status: 'MATCHED', matchedAt: other.matchedAt },
    });
    if (changed.count !== 1) throw new TradeException('TRADE_LIKE_NOT_FOUND');
    await tx.tradeLike.create({ data: mine });
    await tx.tradeMatch.create({
      data: {
        id: input.matchId,
        firstLikeId: other.id,
        secondLikeId: mine.id,
        createdAt: input.now,
      },
    });
    await tx.conversation.create({
      data: {
        id: input.conversationId,
        tradeMatchId: input.matchId,
        createdAt: input.now,
        lastMessageAt: input.now,
        participants: {
          create: [
            // Quem completa o match vê o modal: a mensagem já conta como lida.
            { userId: mine.likerId, lastReadAt: input.now },
            { userId: other.likerId, lastReadAt: null },
          ],
        },
        messages: {
          create: {
            id: input.messageId,
            kind: 'TRADE_MATCHED',
            senderId: null,
            body: null,
            createdAt: input.now,
          },
        },
      },
    });
    const [partnerBook, myBook, partner] = await Promise.all([
      tx.book.findUniqueOrThrow({
        where: { id: mine.bookId },
        include: coverInclude,
      }),
      tx.book.findUniqueOrThrow({
        where: { id: other.bookId },
        include: coverInclude,
      }),
      tx.user.findUniqueOrThrow({ where: { id: other.likerId } }),
    ]);
    return {
      conversationId: input.conversationId,
      partner: personView(partner),
      myBook: bookView(myBook),
      partnerBook: bookView(partnerBook),
    };
  }

  async listReceived(ownerId: string): Promise<ReceivedTradeLikeView[]> {
    const rows = await this.prisma.tradeLike.findMany({
      where: { status: 'PENDING', book: { ...tradeableBook, ownerId } },
      include: { book: { include: coverInclude }, liker: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return Promise.all(rows.map((row) => this.receivedView(row, ownerId)));
  }

  private async receivedView(
    row: Prisma.TradeLikeGetPayload<{
      include: { book: { include: typeof coverInclude }; liker: true };
    }>,
    ownerId: string,
  ): Promise<ReceivedTradeLikeView> {
    return {
      id: row.id,
      createdAt: row.createdAt.toISOString(),
      book: bookView(row.book),
      liker: personView(row.liker),
      likerTradeBookCount: await this.prisma.book.count({
        where: likerShelfWhere(row.likerId, ownerId),
      }),
    };
  }

  async getShelf(
    likeId: string,
    ownerId: string,
  ): Promise<GetTradeShelfOutput | null> {
    const row = await this.prisma.tradeLike.findFirst({
      where: {
        id: likeId,
        status: 'PENDING',
        book: { ...tradeableBook, ownerId },
      },
      include: { book: { include: coverInclude }, liker: true },
    });
    if (!row) return null;
    const books = await this.prisma.book.findMany({
      where: likerShelfWhere(row.likerId, ownerId),
      include: {
        shareTypes: true,
        photos: true,
        owner: { select: { id: true, name: true } },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return {
      like: { ...(await this.receivedView(row, ownerId)) },
      items: books.map(shelfBookView),
    };
  }

  async findReceivedLike(
    likeId: string,
    ownerId: string,
  ): Promise<TradeLike | null> {
    const row = await this.prisma.tradeLike.findFirst({
      where: { id: likeId, book: { ownerId, deletedAt: null } },
    });
    return row ? TradeLike.restore(row) : null;
  }

  async saveDismissal(like: TradeLike): Promise<boolean> {
    const props = like.snapshot;
    const changed = await this.prisma.tradeLike.updateMany({
      where: { id: props.id, status: 'PENDING' },
      data: { status: props.status, dismissedAt: props.dismissedAt },
    });
    return changed.count === 1;
  }
}
