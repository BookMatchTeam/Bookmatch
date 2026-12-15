import { Search } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { useConversations } from '../api/conversations.queries'
import type { ConversationSummary } from '../api/conversations.types'
import { ConversationListItem } from './components/conversation-list-item'
import { ConversationListSkeleton } from './components/conversation-list-skeleton'
import {
  conversationFilters,
  matchesFilter,
  useConversationFilter,
  type ConversationFilter,
} from './use-conversation-filter'

const filterLabels: Record<ConversationFilter, string> = {
  all: 'Todas',
  unread: 'Não lidas',
  trade: 'Trocas',
  loan: 'Empréstimos',
}

/** Texto sem acentos e em minúsculas, para a busca ignorar os dois. */
function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('pt-BR')
}

function matchesSearch(conversation: ConversationSummary, search: string) {
  const term = normalize(search.trim())

  return (
    term === '' ||
    normalize(conversation.book.title).includes(term) ||
    normalize(conversation.partner.name).includes(term)
  )
}

export function MessagesPage() {
  const conversationsQuery = useConversations()
  const { filter, setFilter } = useConversationFilter()
  const [search, setSearch] = useState('')

  const conversations = conversationsQuery.data?.items ?? []
  const unreadTotal = conversations.reduce(
    (total, conversation) => total + conversation.unreadCount,
    0,
  )
  const visibleConversations = conversations.filter(
    (conversation) =>
      matchesFilter(conversation, filter) &&
      matchesSearch(conversation, search),
  )

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col">
      <div className="flex flex-none flex-col gap-3 px-5 pt-1 pb-2.5">
        <h1 className="text-2xl leading-tight font-semibold tracking-tight">
          Mensagens
        </h1>

        <label className="flex h-11 items-center gap-2.5 rounded-xl bg-muted px-3.5 text-muted-foreground focus-within:ring-3 focus-within:ring-ring/50">
          <Search className="size-4.5 flex-none" aria-hidden="true" />
          <span className="sr-only">Buscar conversas</span>
          <input
            className="h-full min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
            type="search"
            placeholder="Buscar por livro ou pessoa"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>

        <div
          className="-mr-5 flex gap-2 overflow-x-auto pr-5 [scrollbar-width:none]"
          role="group"
          aria-label="Filtrar conversas"
        >
          {conversationFilters.map((value) => {
            const active = value === filter

            return (
              <button
                className={cn(
                  'inline-flex h-8.5 flex-none items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                  active &&
                    'border-brand-teal bg-brand-mint font-semibold hover:bg-brand-mint',
                )}
                type="button"
                aria-pressed={active}
                key={value}
                onClick={() => setFilter(value)}
              >
                {filterLabels[value]}
                {value === 'unread' && unreadTotal > 0 ? (
                  <b className="font-semibold text-brand-teal">{unreadTotal}</b>
                ) : null}
              </button>
            )
          })}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pb-4">
        {conversationsQuery.data?.realError ? (
          <div
            className="mx-5 my-3 flex flex-col items-center gap-2 rounded-2xl border p-4 text-center"
            role="alert"
          >
            <p className="text-sm font-semibold">
              {conversationsQuery.data.realError}
            </p>
            <Button
              variant="outline"
              onClick={() => void conversationsQuery.refetch()}
              disabled={conversationsQuery.isFetching}
            >
              Tentar novamente
            </Button>
          </div>
        ) : null}
        {conversationsQuery.isPending ? (
          <ConversationListSkeleton />
        ) : conversationsQuery.isError ? (
          <div
            className="mx-5 mt-4 flex flex-col items-center gap-3 rounded-3xl border p-6 text-center"
            role="alert"
          >
            <p className="text-base font-semibold">
              Não foi possível carregar suas conversas
            </p>
            <p className="text-sm text-muted-foreground">
              {conversationsQuery.error.message}
            </p>
            <Button
              onClick={() => conversationsQuery.refetch()}
              disabled={conversationsQuery.isFetching}
            >
              {conversationsQuery.isFetching ? 'Tentando…' : 'Tentar novamente'}
            </Button>
          </div>
        ) : visibleConversations.length === 0 ? (
          <EmptyState hasConversations={conversations.length > 0} />
        ) : (
          <ul aria-label="Conversas">
            {visibleConversations.map((conversation) => (
              <ConversationListItem
                conversation={conversation}
                key={conversation.id}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function EmptyState({ hasConversations }: { hasConversations: boolean }) {
  return (
    <div className="flex flex-col items-center gap-2 px-8 pt-12 text-center">
      <img
        className="h-16 w-26"
        src="/illustrations/cat-lying-down.svg"
        alt=""
      />
      <p className="mt-2 text-base font-semibold">
        {hasConversations
          ? 'Nenhuma conversa encontrada'
          : 'Você ainda não tem conversas'}
      </p>
      <p className="text-sm text-muted-foreground">
        {hasConversations
          ? 'Tente outro filtro ou outra busca.'
          : 'Quando der match com alguém, a conversa aparece aqui.'}
      </p>
    </div>
  )
}
