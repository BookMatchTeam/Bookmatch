import { useMutation, useQueryClient } from '@tanstack/react-query'

import { bookshelfQueryKey } from '../api/bookshelf.queries'
import { publishBook } from './add-book.api'

export function usePublishBookMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: publishBook,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookshelfQueryKey }),
  })
}
