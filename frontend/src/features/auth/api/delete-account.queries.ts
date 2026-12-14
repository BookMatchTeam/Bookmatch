import { useMutation, useQueryClient } from '@tanstack/react-query'

import { deleteAccount } from './delete-account.api'
import { clearSession } from './session.queries'

/** A API já apagou os cookies; aqui só se descartam a sessão e o cache. */
export function useDeleteAccount() {
  const client = useQueryClient()

  return useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => clearSession(client),
  })
}
