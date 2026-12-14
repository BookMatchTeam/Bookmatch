import { useQuery } from '@tanstack/react-query'

import { getBookshelf } from './bookshelf.api'

export const bookshelfQueryKey = ['bookshelf'] as const

export function useBookshelf() {
  return useQuery({
    queryKey: bookshelfQueryKey,
    queryFn: ({ signal }) => getBookshelf(signal),
  })
}
