import { useInfiniteQuery, type InfiniteData } from '@tanstack/react-query'

import { getBookFeed, toFeedBook } from './discovery.api'
import type { BookFeedResponse } from './discovery.types'

export const bookFeedQueryKey = ['discovery', 'feed'] as const

function selectBooks(data: InfiniteData<BookFeedResponse, string | null>) {
  return data.pages.flatMap((page) => page.items).map(toFeedBook)
}

/** Feed da home, em páginas de 10, pedidas pelo `nextCursor`. */
export function useBookFeed() {
  return useInfiniteQuery({
    queryKey: bookFeedQueryKey,
    queryFn: ({ pageParam, signal }) => getBookFeed(pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    select: selectBooks,
    // Refazer as páginas com a pessoa rolando deslocaria os cards. O feed é
    // atualizado quando a tela é aberta de novo.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
