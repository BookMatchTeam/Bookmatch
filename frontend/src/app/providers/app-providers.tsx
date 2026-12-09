import { QueryClientProvider } from '@tanstack/react-query'
import type { PropsWithChildren } from 'react'

import { clearSession } from '@/features/auth'
import { onSessionExpired, queryClient } from '@/services/api'

// Um 401 UNAUTHENTICATED em qualquer chamada encerra a sessão no frontend. O
// AuthenticatedLayout então leva a pessoa para /entrar.
onSessionExpired(() => {
  void clearSession(queryClient)
})

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}
