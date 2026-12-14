import { apiClient } from '@/services/api'

import type { SessionUser } from './session.types'

export function changeName(name: string) {
  return apiClient.put<SessionUser>('api/me/name', { name })
}
