import { useMutation, useQueryClient } from '@tanstack/react-query'

import { setSessionUser } from '@/features/auth/api/session.queries'

import { signIn } from './sign-in.api'

export function useSignInMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: signIn,
    onSuccess: (user) => setSessionUser(queryClient, user),
  })
}
