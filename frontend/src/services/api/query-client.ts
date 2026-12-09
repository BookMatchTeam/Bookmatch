import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'

import { isApiError } from '@/services/api/api-error'

const defaultStaleTimeMs = 30_000
const maximumRetryCount = 1

type SessionExpiredListener = () => void

const sessionExpiredListeners = new Set<SessionExpiredListener>()

function shouldRetry(failureCount: number, error: unknown) {
  if (failureCount >= maximumRetryCount || !isApiError(error)) {
    return false
  }

  return ['network', 'server', 'timeout'].includes(error.kind)
}

/**
 * `401` `UNAUTHENTICATED` representa sessão ausente ou expirada. Outros `401`,
 * como `INVALID_CREDENTIALS` no login, são tratados pela própria tela.
 */
export function isSessionExpiredError(error: unknown) {
  return (
    isApiError(error) &&
    error.kind === 'unauthorized' &&
    error.code === 'UNAUTHENTICATED'
  )
}

function notifySessionExpired(error: unknown) {
  if (!isSessionExpiredError(error)) return

  sessionExpiredListeners.forEach((listener) => listener())
}

/**
 * Registra uma função chamada sempre que uma query ou mutation falha porque a
 * sessão expirou. Devolve a função que cancela o registro.
 */
export function onSessionExpired(listener: SessionExpiredListener) {
  sessionExpiredListeners.add(listener)

  return () => {
    sessionExpiredListeners.delete(listener)
  }
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: notifySessionExpired }),
  mutationCache: new MutationCache({ onError: notifySessionExpired }),
  defaultOptions: {
    queries: {
      networkMode: 'online',
      retry: shouldRetry,
      staleTime: defaultStaleTimeMs,
    },
    mutations: {
      networkMode: 'online',
      retry: false,
    },
  },
})
