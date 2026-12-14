import { useSearchParams } from 'react-router'

import type { ConversationSummary } from '../api/conversations.types'

export const conversationFilters = ['all', 'unread', 'trade', 'loan'] as const

export type ConversationFilter = (typeof conversationFilters)[number]

const defaultFilter: ConversationFilter = 'all'

/** Nomes dos filtros na URL, em português como as rotas. */
const filterSlugs: Record<ConversationFilter, string> = {
  all: 'todas',
  unread: 'nao-lidas',
  trade: 'trocas',
  loan: 'emprestimos',
}

function parseFilter(slug: string | null): ConversationFilter {
  return (
    conversationFilters.find((filter) => filterSlugs[filter] === slug) ??
    defaultFilter
  )
}

export function matchesFilter(
  conversation: ConversationSummary,
  filter: ConversationFilter,
) {
  switch (filter) {
    case 'unread':
      return conversation.unreadCount > 0
    case 'trade':
    case 'loan':
      return conversation.dealType === filter
    default:
      return true
  }
}

/** Filtro da lista de conversas, guardado na URL. */
export function useConversationFilter() {
  const [searchParams, setSearchParams] = useSearchParams()

  return {
    filter: parseFilter(searchParams.get('filtro')),
    setFilter: (value: ConversationFilter) =>
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)

          if (value === defaultFilter) next.delete('filtro')
          else next.set('filtro', filterSlugs[value])

          return next
        },
        { replace: true },
      ),
  }
}
