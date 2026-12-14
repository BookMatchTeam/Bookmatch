import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { setSessionUser } from '@/features/auth/api/session.queries'
import type { SessionUser } from '@/features/auth/api/session.types'
import {
  completeGoogleSignUp,
  getGoogleSignUp,
  uploadProfilePhoto,
} from './complete-sign-up.api'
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

/** Cadastro concluído, com o resultado do envio da foto. */
export interface CompletedSignUp {
  user: SessionUser
  /** A pessoa escolheu uma foto, mas ela não foi salva (foto-perfil RN-22). */
  photoFailed: boolean
}

interface CompleteSignUpVariables {
  data: CompleteSignUpData
  photo: Blob | null
}

/**
 * Conclui o cadastro e, se houver foto, a envia em seguida, já com a sessão
 * aberta. Uma falha no envio da foto não desfaz o cadastro (foto-perfil RN-21,
 * RN-22). A sessão só vai para o cache no fim, para o pop-up não fechar no
 * meio do envio.
 */
export function useCompleteGoogleSignUp() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      data,
      photo,
    }: CompleteSignUpVariables): Promise<CompletedSignUp> => {
      const user = await completeGoogleSignUp(data)

      if (!photo) return { user, photoFailed: false }

      try {
        const { photoUrl } = await uploadProfilePhoto(photo)

        return { user: { ...user, photoUrl }, photoFailed: false }
      } catch {
        return { user, photoFailed: true }
      }
    },
    onSuccess: ({ user }) => setSessionUser(queryClient, user),
  })
}
