import { useMutation, useQueryClient } from '@tanstack/react-query'

import { getBookshelf } from '../api/bookshelf.api'
import { bookshelfQueryKey } from '../api/bookshelf.queries'
import type { Bookshelf } from '../api/bookshelf.types'
import { createBook } from './add-book.api'
import type { PublishBookRequest, PublishBookResponse } from './add-book.types'

/**
 * Publica o livro e recarrega a estante, para a comemoração mostrar quantos
 * livros ela tem (RN-28).
 */
export function usePublishBookMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (
      request: PublishBookRequest,
    ): Promise<PublishBookResponse> => {
      const previous = queryClient.getQueryData<Bookshelf>(bookshelfQueryKey)
      const book = await createBook(request)
      // O livro já foi gravado: uma falha ao recarregar não desfaz a
      // publicação, só deixa a contagem estimada.
      const shelf = await queryClient
        .fetchQuery({
          queryKey: bookshelfQueryKey,
          queryFn: ({ signal }) => getBookshelf(signal),
          staleTime: 0,
        })
        .catch(() => {
          void queryClient.invalidateQueries({ queryKey: bookshelfQueryKey })
          return null
        })

      return {
        book,
        offeredCount: shelf
          ? shelf.offered.length
          : (previous?.offered.length ?? 0) + 1,
      }
    },
  })
}
