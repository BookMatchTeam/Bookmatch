import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { setSessionUser } from '@/features/auth/api/session.queries'
import type { SessionUser } from '@/features/auth/api/session.types'
import { completeGoogleSignUp, getGoogleSignUp } from './complete-sign-up.api'
import type { CompleteSignUpData } from './complete-sign-up.schema'

export const googleSignUpQueryKey = ['auth', 'google-sign-up'] as const

/**
 * Cadastro pelo Google ainda não concluído. Só é consultado sem sessão: a API
 * responde `401` `GOOGLE_SIGN_UP_EXPIRED` quando não há cadastro em andamento.
 */
export function useGoogleSignUp({ enabled }: { enabled: boolean }) {
  return useQuery({
    queryKey: googleSignUpQueryKey,
    queryFn: ({ signal }) => getGoogleSignUp(signal),
    enabled,
    retry: false,
  })
}

/** Cadastro obrigatório concluído, antes do convite opcional de perfil. */
export interface CompletedSignUp {
  user: SessionUser
}
export function useCompleteGoogleSignUp() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: CompleteSignUpData): Promise<CompletedSignUp> => ({
      user: await completeGoogleSignUp(data),
    }),
    onSuccess: ({ user }) => setSessionUser(queryClient, user),
  })
}
