import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type {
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
    partner: {
      id: partner.id,
      name: partner.name,
      photoUrl: partner.profilePhotoId
        ? `/api/users/${partner.id}/profile-photo/${partner.profilePhotoId}`
        : null,
    },
    loan: {
      status: 'APPROVED',
      loanDays: row.loanRequest.loanDays!,
      book: {
        id: book.id,
        title: book.title,
        coverUrl: book.photos[0]
          ? `/api/books/${book.id}/photos/${book.photos[0].id}`
          : '',
      },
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
  async listConversations(userId: string): Promise<ConversationSummaryView[]> {
    const rows = await this.prisma.conversation.findMany({
      where: { participants: { some: { userId } } },
      include,
      orderBy: [{ lastMessageAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map((row) => {
      const view = conversationView(row, userId),
        last = view.messages.at(-1)!;
      return {
        id: view.id,
        type: 'LOAN',
        partner: view.partner,
        book: view.loan.book,
        unreadCount: view.unreadCount,
        lastMessage: {
          kind: last.kind,
          text: last.text,
          sentAt: last.sentAt,
          fromMe: last.fromMe,
        },
      };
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
  ): Promise<MessageView | null> {
    return this.prisma.$transaction(async (tx) => {
      const participant = await tx.conversationParticipant.findUnique({
        where: {
          conversationId_userId: {
            conversationId: input.conversationId,
            userId: input.userId,
          },
        },
      });
      if (!participant) return null;
      // Ordena escritas da conversa e evita que uma leitura antiga recue o marcador.
      await tx.$queryRaw`SELECT id FROM conversations WHERE id = ${input.conversationId} FOR UPDATE`;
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
      return messageView(message, input.userId);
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
