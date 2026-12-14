import { apiClient } from '@/services/api'

import type { SignUpFormData } from './sign-up.schema'
import type { SignUpRequest, SignUpResponse } from './sign-up.types'

/** Envia só o código da cidade; a UF serviu apenas para filtrar a busca. */
export function signUp({
  name,
  email,
  password,
  city,
  acceptedTerms,
}: SignUpFormData) {
  const body: SignUpRequest = {
    name,
    email,
    password,
    cityId: city,
    acceptedTerms,
  }

  return apiClient.post<SignUpResponse>('api/auth/sign-up', body)
}
