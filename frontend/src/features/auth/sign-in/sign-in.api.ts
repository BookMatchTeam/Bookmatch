import { apiClient } from '@/services/api'

import type { SignInRequest, SignInResponse } from './sign-in.types'

export function signIn(body: SignInRequest) {
  return apiClient.post<SignInResponse>('api/auth/sign-in', body)
}
