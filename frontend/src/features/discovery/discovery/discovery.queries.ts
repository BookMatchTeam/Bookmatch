import { useInfiniteQuery, type InfiniteData } from '@tanstack/react-query'
import { useCallback } from 'react'

import { getBookFeed, toFeedBook } from './discovery.api'
import { withExamples } from './discovery.mock-data'
import type { BookFeedResponse } from './discovery.types'

export const bookFeedQueryKey = ['discovery', 'feed'] as const

function selectBooks(
  data: InfiniteData<BookFeedResponse, string | null>,
  hiddenExampleIds: ReadonlySet<string>,
) {
  return withExamples(
    data.pages.flatMap((page) => page.items).map(toFeedBook),
    hiddenExampleIds,
  )
}

/**
 * Feed da home, em páginas de 10, pedidas pelo `nextCursor`, com os livros de
 * exemplo intercalados, menos os de `hiddenExampleIds` (match-troca RN-23).
 */
export function useBookFeed(hiddenExampleIds: ReadonlySet<string>) {
  const select = useCallback(
    (data: InfiniteData<BookFeedResponse, string | null>) =>
      selectBooks(data, hiddenExampleIds),
    [hiddenExampleIds],
  )
  return useInfiniteQuery({
    queryKey: bookFeedQueryKey,
    queryFn: ({ pageParam, signal }) => getBookFeed(pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    select,
    // Refazer as páginas com a pessoa rolando deslocaria os cards. O feed é
    // atualizado quando a tela é aberta de novo.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
