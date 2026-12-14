import { useQuery } from '@tanstack/react-query'

import { getMyProfile } from './profile.api'

export const myProfileQueryKey = ['profile', 'me'] as const

export function useMyProfile() {
  return useQuery({
    queryKey: myProfileQueryKey,
    queryFn: () => getMyProfile(),
  })
}
