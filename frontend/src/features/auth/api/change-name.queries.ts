import { useMutation, useQueryClient } from '@tanstack/react-query'

import { changeName } from './change-name.api'
import { updateSessionUser } from './session.queries'

export function useChangeName() {
  const client = useQueryClient()

  return useMutation({
    mutationFn: changeName,
    onSuccess: (user) => updateSessionUser(client, user),
  })
}
