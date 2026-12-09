import { apiClient, isApiError } from '@/services/api'

import type { SessionUser } from './session.types'

/**
 * Consulta quem está logado. Sem sessão válida, a API responde `401` e esta
 * função devolve `null`, para que a ausência de sessão não seja tratada como
 * falha.
 */
export async function getSession(signal?: AbortSignal) {
  try {
    return await apiClient.get<SessionUser>('api/auth/session', { signal })
  } catch (error) {
    if (isApiError(error) && error.kind === 'unauthorized') {
      return null
    }

    throw error
  }
}

export function signOut() {
  return apiClient.post<void>('api/auth/sign-out')
}
