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

export interface ProfilePhotoResponse {
  /** Endereço da foto, relativo à raiz da API. */
  photoUrl: string
}

/** Envia a foto de perfil do usuário da sessão (foto-perfil RN-21). */
export function uploadProfilePhoto(photo: Blob) {
  const form = new FormData()
  form.append('photo', photo, 'profile-photo.jpg')

  return apiClient.put<ProfilePhotoResponse>('api/me/profile-photo', form)
}

/** Envia só o código da cidade; a UF serviu apenas para filtrar a busca. */
export function completeGoogleSignUp({
  name,
  city,
  acceptedTerms,
}: CompleteSignUpData) {
  return apiClient.post<SessionUser>('api/auth/google/sign-up', {
    name,
    cityId: city,
    acceptedTerms,
  })
}
