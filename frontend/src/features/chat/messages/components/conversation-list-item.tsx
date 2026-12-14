import { Link, generatePath } from 'react-router'

import { paths } from '@/app/router/paths'
import { UserAvatar } from '@/components/user-avatar'
import { cn } from '@/lib/utils'

import type { ConversationSummary } from '../../api/conversations.types'
import {
  dealLabels,
  formatConversationTime,
} from '../../lib/conversation-format'

export function ConversationListItem({
  conversation,
}: {
  conversation: ConversationSummary
}) {
  const { book, partner, lastMessage, unreadCount } = conversation
  const unread = unreadCount > 0

  return (
    <li>
      <Link
        className="flex items-center gap-3.5 px-5 py-3 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset"
        to={generatePath(paths.conversation, {
          conversationId: conversation.id,
        })}
      >
        <span className="relative h-16 w-13 flex-none">
          <img
            className="h-16 w-11.5 rounded-md bg-brand-mint object-cover"
            src={book.photo}
            alt=""
          />
          <UserAvatar
            className="absolute -right-0.5 -bottom-1 size-6.5 text-xs ring-2 ring-background"
            name={partner.name}
            colorSeed={partner.id}
            photoUrl={partner.photoUrl}
          />
        </span>

        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center gap-2">
            <span className="truncate text-base font-semibold">
              {book.title}
            </span>
            <time
              className={cn(
                'ml-auto flex-none text-xs',
                unread
                  ? 'font-semibold text-brand-teal'
                  : 'text-muted-foreground',
              )}
              dateTime={lastMessage.sentAt}
            >
              {formatConversationTime(lastMessage.sentAt)}
            </time>
          </span>
          <span className="truncate text-sm text-soft-foreground">
            com {partner.name} · {dealLabels[conversation.dealType]}
          </span>
          <span className="flex items-center gap-2">
            <span
              className={cn(
                'min-w-0 flex-1 truncate text-sm',
                unread ? 'font-semibold' : 'text-muted-foreground',
              )}
            >
              {lastMessage.fromMe ? 'Você: ' : null}
              {lastMessage.text}
            </span>
            {unread ? (
              <span
                className="inline-flex h-5 min-w-5 flex-none items-center justify-center rounded-full bg-brand-teal px-1.5 text-xs font-semibold text-background"
                aria-label={
                  unreadCount === 1
                    ? '1 mensagem não lida'
                    : `${unreadCount} mensagens não lidas`
                }
              >
                {unreadCount}
              </span>
            ) : null}
          </span>
        </span>
      </Link>
    </li>
  )
}
