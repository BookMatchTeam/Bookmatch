import { ChevronLeft, EllipsisVertical } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'

import { paths } from '@/app/router/paths'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { UserAvatar } from '@/components/user-avatar'

import {
  useConversation,
  useMarkConversationAsRead,
  useSendMessage,
} from '../api/conversations.queries'
import type { Conversation } from '../api/conversations.types'
import { dealSubtitles } from '../lib/conversation-format'
import { DealCard } from './components/deal-card'
import { MessageComposer } from './components/message-composer'
import { MessageList } from './components/message-list'

export function ConversationPage() {
  const { conversationId = '' } = useParams()
  const conversationQuery = useConversation(conversationId)
  const { mutate: markAsRead } = useMarkConversationAsRead()
  const sendMessage = useSendMessage()

  const loadedId = conversationQuery.data?.id
  const messageCount = conversationQuery.data?.messages.length
  useEffect(() => {
    if (loadedId) markAsRead(loadedId)
  }, [loadedId, messageCount, markAsRead])

  const conversation = conversationQuery.data

  if (conversationQuery.isPending) {
    return (
      <ConversationShell header={<HeaderSkeleton />}>
        <div
          className="flex flex-1 flex-col justify-end gap-3 p-4"
          role="status"
          aria-label="Carregando conversa"
        >
          <Skeleton className="h-14 w-3/5 rounded-2xl" />
          <Skeleton className="h-14 w-3/5 self-end rounded-2xl" />
          <Skeleton className="h-10 w-1/2 rounded-2xl" />
        </div>
      </ConversationShell>
    )
  }

  if (conversationQuery.isError || !conversation) {
    return (
      <ConversationShell header={<ConversationHeader />}>
        <div
          className="mx-4 mt-6 flex flex-col items-center gap-3 rounded-3xl border p-6 text-center"
          role="alert"
        >
          <p className="text-base font-semibold">
            {conversationQuery.isError
              ? 'Não foi possível carregar a conversa'
              : 'Conversa não encontrada'}
          </p>
          <p className="text-sm text-muted-foreground">
            {conversationQuery.isError
              ? conversationQuery.error.message
              : 'Ela pode ter sido encerrada.'}
          </p>
          {conversationQuery.isError ? (
            <Button
              onClick={() => conversationQuery.refetch()}
              disabled={conversationQuery.isFetching}
            >
              {conversationQuery.isFetching ? 'Tentando…' : 'Tentar novamente'}
            </Button>
          ) : (
            <Link className={buttonVariants()} to={paths.messages}>
              Ver conversas
            </Link>
          )}
        </div>
      </ConversationShell>
    )
  }

  const { partner, deal } = conversation

  return (
    <ConversationShell
      header={
        <ConversationHeader>
          <UserAvatar
            className="size-9.5 text-xs"
            name={partner.name}
            colorSeed={partner.id}
            photoUrl={partner.photoUrl}
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="truncate text-base font-semibold">{partner.name}</h1>
            <p className="truncate text-xs text-muted-foreground">
              {deal.type === 'loan' && deal.status === 'Aprovado'
                ? `Empréstimo · ${deal.book.title}`
                : deal.type === 'trade' && deal.status === 'Deu match'
                  ? `Troca · ${deal.book.title}`
                  : dealSubtitles[deal.type]}
            </p>
          </div>
          {/* Ainda sem ações na conversa, como na referência. */}
          <Button
            className="size-11 rounded-full"
            variant="ghost"
            size="icon"
            aria-label="Mais opções"
          >
            <EllipsisVertical className="size-5.5" />
          </Button>
        </ConversationHeader>
      }
    >
      <DealCard deal={deal} />
      <MessageList
        messages={conversation.messages}
        bookTitle={deal.book.title}
      />
      {sendMessage.isError ? (
        <p className="px-4 pb-2 text-sm text-destructive" role="alert">
          Não foi possível enviar. {sendMessage.error.message}
        </p>
      ) : null}
      <MessageComposer
        suggestions={tradeSuggestions(conversation)}
        isSending={sendMessage.isPending}
        onSend={(text) =>
          sendMessage.mutateAsync({ conversationId: conversation.id, text })
        }
      />
    </ConversationShell>
  )
}

/**
 * Atalhos da conversa de troca enquanto ninguém escreveu (match-troca
 * RN-22): cada um preenche o campo de mensagem.
 */
function tradeSuggestions(conversation: Conversation) {
  if (
    conversation.deal.type !== 'trade' ||
    conversation.messages.some((message) => message.kind === 'text')
  )
    return []
  const name = conversation.partner.name.trim().split(/\s+/)[0]
  return [
    { label: 'Sugerir um local', text: 'Podemos fazer a troca em ' },
    { label: 'Sugerir um horário', text: 'Que tal trocarmos ' },
    { label: `Oi, ${name}!`, text: `Oi, ${name}!` },
  ]
}

function ConversationShell({
  header,
  children,
}: {
  header: ReactNode
  children: ReactNode
}) {
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col md:border-x">
      {header}
      {children}
    </div>
  )
}

function ConversationHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="flex h-15 flex-none items-center gap-2.5 border-b pr-2 pl-1">
      <Link
        className={buttonVariants({
          className: 'size-11 rounded-full',
          variant: 'ghost',
          size: 'icon',
        })}
        to={paths.messages}
        aria-label="Voltar para as conversas"
      >
        <ChevronLeft className="size-6" />
      </Link>
      {children}
    </header>
  )
}

function HeaderSkeleton() {
  return (
    <ConversationHeader>
      <Skeleton className="size-9.5 rounded-full" />
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-3 w-20" />
      </div>
    </ConversationHeader>
  )
}
