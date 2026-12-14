import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { updateSessionUser } from '@/features/auth'
import {
  getMyProfile,
  getGenres,
  updateProfile,
  uploadProfilePhoto,
  markProfilePromptSeen,
} from './profile.api'
import { mockProfile } from './profile.mock-data'
import type { MyProfile } from './profile.types'
export const myProfileQueryKey = ['profile', 'me'] as const
export function useMyProfile() {
  return useQuery({
    queryKey: myProfileQueryKey,
    queryFn: ({ signal }) => getMyProfile(signal),
  })
}
export function useGenres() {
  return useQuery({
    queryKey: ['profile', 'genres'],
    queryFn: ({ signal }) => getGenres(signal),
    staleTime: Infinity,
  })
}
export function useUpdateProfile() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: updateProfile,
    onSuccess: async (about) => {
      await client.cancelQueries({ queryKey: myProfileQueryKey })
      client.setQueryData<MyProfile>(myProfileQueryKey, (current) => ({
        ...(current ?? mockProfile),
        ...about,
      }))
    },
  })
}
export function useUploadProfilePhoto() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: uploadProfilePhoto,
    onSuccess: ({ photoUrl }) => updateSessionUser(client, { photoUrl }),
  })
}
export function useMarkProfilePromptSeen() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: markProfilePromptSeen,
    onSuccess: () => updateSessionUser(client, { profilePromptPending: false }),
    retry: false,
  })
}
