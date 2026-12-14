import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'

import { getSession, signOut } from './session.api'
import type { SessionUser } from './session.types'

export const sessionQueryKey = ['auth', 'session'] as const

/**
 * Sessão atual: o usuário logado, `null` sem sessão ou `undefined` enquanto a
 * primeira consulta não termina. A consulta também renova o cookie depois de
 * metade da validade.
 */
export function useSession() {
  return useQuery({
    queryKey: sessionQueryKey,
    queryFn: ({ signal }) => getSession(signal),
  })
}

function removeUserQueries(queryClient: QueryClient) {
  queryClient.removeQueries({
    predicate: (query) =>
      query.queryKey[0] !== sessionQueryKey[0] ||
      query.queryKey[1] !== sessionQueryKey[1],
  })
}

async function replaceSession(
  queryClient: QueryClient,
  session: SessionUser | null,
) {
  // Uma consulta da sessão ainda em andamento sobrescreveria o valor novo.
  await queryClient.cancelQueries({ queryKey: sessionQueryKey })
  removeUserQueries(queryClient)
  queryClient.setQueryData(sessionQueryKey, session)
}

/** Grava o usuário que acabou de entrar e descarta dados de outra conta. */
export function setSessionUser(queryClient: QueryClient, user: SessionUser) {
  return replaceSession(queryClient, user)
}

/** Marca a sessão como encerrada e descarta os dados do usuário. */
export function clearSession(queryClient: QueryClient) {
  return replaceSession(queryClient, null)
}

export function useSignOutMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: signOut,
    onSuccess: () => clearSession(queryClient),
  })
}

/** Atualiza dados da mesma conta sem descartar o cache das telas. */
export async function updateSessionUser(
  queryClient: QueryClient,
  changes: Partial<SessionUser>,
) {
  await queryClient.cancelQueries({ queryKey: sessionQueryKey })
  queryClient.setQueryData<SessionUser | null>(sessionQueryKey, (current) =>
    current ? { ...current, ...changes } : current,
  )
}
