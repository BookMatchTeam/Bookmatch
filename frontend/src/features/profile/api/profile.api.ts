import { apiClient } from '@/services/api'
import { mockProfile } from './profile.mock-data'
import type {
  Genre,
  MyProfile,
  ProfileAbout,
  UpdateProfile,
} from './profile.types'
/** Apenas as seções fora do escopo continuam com os dados de exemplo. */
export async function getMyProfile(signal?: AbortSignal): Promise<MyProfile> {
  const about = await apiClient.get<ProfileAbout>('api/me/profile', { signal })
  return { ...structuredClone(mockProfile), ...about }
}
export function getGenres(signal?: AbortSignal) {
  return apiClient.get<Genre[]>('api/genres', { signal })
}
export function updateProfile(data: UpdateProfile) {
  return apiClient.put<ProfileAbout>('api/me/profile', data)
}
export function markProfilePromptSeen() {
  return apiClient.post<void>('api/me/profile-prompt/seen')
}
export function uploadProfilePhoto(photo: Blob) {
  const form = new FormData()
  form.append('photo', photo, 'profile-photo.jpg')
  return apiClient.put<{ photoUrl: string }>('api/me/profile-photo', form)
}
