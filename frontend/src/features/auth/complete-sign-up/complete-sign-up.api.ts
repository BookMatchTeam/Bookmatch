import { apiClient } from '@/services/api'
import type { SessionUser } from '@/features/auth/api/session.types'
import type { CompleteSignUpData } from './complete-sign-up.schema'

export interface GoogleSignUpState {
  email: string
  name: string
  from: string
}

export function getGoogleSignUp(signal?: AbortSignal) {
  return apiClient.get<GoogleSignUpState>('api/auth/google/sign-up', { signal })
}

export function completeGoogleSignUp(data: CompleteSignUpData) {
  return apiClient.post<SessionUser>('api/auth/google/sign-up', data)
}
