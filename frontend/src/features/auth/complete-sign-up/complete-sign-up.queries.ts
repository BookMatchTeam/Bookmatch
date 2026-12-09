import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { setSessionUser } from '@/features/auth/api/session.queries'
import { completeGoogleSignUp, getGoogleSignUp } from './complete-sign-up.api'

export function useGoogleSignUp() {
  return useQuery({
    queryKey: ['auth', 'google-sign-up'],
    queryFn: ({ signal }) => getGoogleSignUp(signal),
    retry: false,
  })
}

export function useCompleteGoogleSignUp() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: completeGoogleSignUp,
    onSuccess: (user) => setSessionUser(queryClient, user),
  })
}
