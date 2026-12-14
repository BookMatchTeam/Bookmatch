import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type {
  ChatBookView,
  ChatPartnerView,
  ConversationSummaryView,
  ConversationView,
  MessageView,
} from '../../application/gateways/chat-views.js';
import type { ListConversationsGateway } from '../../application/usecases/list-conversations/list-conversations.gateway.js';
import type { GetConversationGateway } from '../../application/usecases/get-conversation/get-conversation.gateway.js';
import type { SendMessageGateway } from '../../application/usecases/send-message/send-message.gateway.js';
import type { MarkConversationAsReadGateway } from '../../application/usecases/mark-conversation-as-read/mark-conversation-as-read.gateway.js';

const include = {
  loanRequest: {
    include: {
      book: { include: { photos: { where: { role: 'COVER' as const } } } },
    },
  },
  participants: { include: { user: true } },
  messages: {
    orderBy: [{ createdAt: 'asc' as const }, { id: 'asc' as const }],
  },
} satisfies Prisma.ConversationInclude;
type ConversationRow = Prisma.ConversationGetPayload<{
  include: typeof include;
}>;
function messageView(
  row: {
    id: string;
    kind: 'TEXT' | 'LOAN_APPROVED';
    body: string | null;
    senderId: string | null;
    createdAt: Date;
  },
  userId: string,
): MessageView {
  return {
    id: row.id,
    kind: row.kind,
    text: row.body,
    sentAt: row.createdAt.toISOString(),
    fromMe: row.senderId === userId,
  };
}
function partnerView(user: {
  id: string;
  name: string;
  profilePhotoId: string | null;
}): ChatPartnerView {
  return {
    id: user.id,
    name: user.name,
    photoUrl: user.profilePhotoId
      ? `/api/users/${user.id}/profile-photo/${user.profilePhotoId}`
      : null,
  };
}
function bookView(book: {
  id: string;
  title: string;
  photos: { id: string }[];
}): ChatBookView {
  return {
    id: book.id,
    title: book.title,
    coverUrl: book.photos[0]
      ? `/api/books/${book.id}/photos/${book.photos[0].id}`
      : '',
  };
}
/** Mensagens que contam como não lidas para `userId` (RN-31). */
function unreadWhere(
  userId: string,
  conversationId: string,
  lastReadAt: Date | null,
): Prisma.MessageWhereInput {
  return {
    conversationId,
    OR: [{ senderId: null }, { senderId: { not: userId } }],
    ...(lastReadAt ? { createdAt: { gt: lastReadAt } } : {}),
  };
}
function conversationView(
  row: ConversationRow,
  userId: string,
): ConversationView {
  const me = row.participants.find((p) => p.userId === userId)!;
  const partner = row.participants.find((p) => p.userId !== userId)!.user;
  const book = row.loanRequest.book;
  const unreadCount = row.messages.filter(
    (m) =>
      m.senderId !== userId &&
      (me.lastReadAt === null || m.createdAt > me.lastReadAt),
  ).length;
  return {
    id: row.id,
    type: 'LOAN',
    myRole: book.ownerId === userId ? 'LENDER' : 'BORROWER',
    partner: partnerView(partner),
    loan: {
      status: 'APPROVED',
      loanDays: row.loanRequest.loanDays!,
      book: bookView(book),
    },
    unreadCount,
    messages: row.messages.map((m) => messageView(m, userId)),
  };
}

@Injectable()
export class PrismaChatGateway
  implements
    ListConversationsGateway,
    GetConversationGateway,
    SendMessageGateway,
    MarkConversationAsReadGateway
{
  constructor(private readonly prisma: PrismaService) {}
  /**
   * Três consultas, qualquer que seja o tamanho do histórico: as conversas do
   * usuário, a última mensagem de cada uma (pelo `last_message_at`, no índice
   * `(conversation_id, created_at)`) e a contagem de não lidas no banco.
   */
  async listConversations(userId: string): Promise<ConversationSummaryView[]> {
    const participations = await this.prisma.conversationParticipant.findMany({
      where: { userId },
      select: {
        lastReadAt: true,
        conversation: {
          select: {
            id: true,
            lastMessageAt: true,
            loanRequest: {
              select: {
                book: {
                  select: {
                    id: true,
                    title: true,
                    photos: {
                      where: { role: 'COVER' },
                      select: { id: true },
                    },
                  },
                },
              },
            },
            participants: {
              where: { userId: { not: userId } },
              select: {
                user: {
                  select: { id: true, name: true, profilePhotoId: true },
                },
              },
            },
          },
        },
      },
      orderBy: [
        { conversation: { lastMessageAt: 'desc' } },
        { conversationId: 'desc' },
      ],
    });
    if (participations.length === 0) return [];

    const [lastMessages, unread] = await Promise.all([
      this.prisma.message.findMany({
        where: {
          OR: participations.map(({ conversation }) => ({
            conversationId: conversation.id,
            createdAt: conversation.lastMessageAt,
          })),
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
      this.prisma.message.groupBy({
        by: ['conversationId'],
        where: {
          OR: participations.map(({ conversation, lastReadAt }) =>
            unreadWhere(userId, conversation.id, lastReadAt),
          ),
        },
        _count: { _all: true },
      }),
    ]);
    const lastByConversation = new Map<string, (typeof lastMessages)[number]>();
    for (const message of lastMessages)
      if (!lastByConversation.has(message.conversationId))
        lastByConversation.set(message.conversationId, message);
    const unreadByConversation = new Map(
      unread.map((row) => [row.conversationId, row._count._all]),
    );

    return participations.flatMap(({ conversation }) => {
      const last = lastByConversation.get(conversation.id);
      const partner = conversation.participants[0]?.user;
      if (!last || !partner) return [];
      return [
        {
          id: conversation.id,
          type: 'LOAN' as const,
          partner: partnerView(partner),
          book: bookView(conversation.loanRequest.book),
          unreadCount: unreadByConversation.get(conversation.id) ?? 0,
          lastMessage: {
            kind: last.kind,
            text: last.body,
            sentAt: last.createdAt.toISOString(),
            fromMe: last.senderId === userId,
          },
        },
      ];
    });
  }
  async getConversation(
    userId: string,
    conversationId: string,
  ): Promise<ConversationView | null> {
    const row = await this.prisma.conversation.findFirst({
      where: { id: conversationId, participants: { some: { userId } } },
      include,
    });
    return row ? conversationView(row, userId) : null;
  }
  async sendMessage(
    input: Parameters<SendMessageGateway['sendMessage']>[0],
  ): ReturnType<SendMessageGateway['sendMessage']> {
    return this.prisma.$transaction(async (tx) => {
      // Ordena escritas da conversa e evita que uma leitura antiga recue o
      // marcador. A trava vem antes de qualquer leitura: com o snapshot
      // isolation do MariaDB, travar depois falha (erro 1020) quando outra
      // mensagem acabou de atualizar a conversa.
      await tx.$queryRaw`SELECT id FROM conversations WHERE id = ${input.conversationId} FOR UPDATE`;
      const participant = await tx.conversationParticipant.findUnique({
        where: {
          conversationId_userId: {
            conversationId: input.conversationId,
            userId: input.userId,
          },
        },
      });
      if (!participant) return null;
      const message = await tx.message.create({
        data: {
          id: input.id,
          conversationId: input.conversationId,
          senderId: input.userId,
          kind: 'TEXT',
          body: input.text,
          createdAt: input.now,
        },
      });
      await tx.conversation.updateMany({
        where: { id: input.conversationId, lastMessageAt: { lt: input.now } },
        data: { lastMessageAt: input.now },
      });
      await tx.conversationParticipant.updateMany({
        where: {
          conversationId: input.conversationId,
          userId: input.userId,
          OR: [{ lastReadAt: null }, { lastReadAt: { lt: input.now } }],
        },
        data: { lastReadAt: input.now },
      });
      const participants = await tx.conversationParticipant.findMany({
        where: { conversationId: input.conversationId },
        select: { userId: true },
      });
      return {
        message: {
          id: message.id,
          text: message.body ?? '',
          sentAt: message.createdAt,
          senderId: input.userId,
        },
        participantIds: participants.map((p) => p.userId),
      };
    });
  }
  async markRead(
    userId: string,
    conversationId: string,
    now: Date,
  ): Promise<boolean> {
    const participant = await this.prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
    });
    if (!participant) return false;
    await this.prisma.conversationParticipant.updateMany({
      where: {
        conversationId,
        userId,
        OR: [{ lastReadAt: null }, { lastReadAt: { lt: now } }],
      },
      data: { lastReadAt: now },
    });
    return true;
  }
}
