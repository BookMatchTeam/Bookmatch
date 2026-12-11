import { useQuery } from '@tanstack/react-query'

import { getDiscoveryFeed } from './discovery.api'
import type { DiscoveryFeedParams } from './discovery.types'

export const discoveryFeedQueryKey = (params: DiscoveryFeedParams) =>
  ['discovery', 'feed', params] as const

export function useDiscoveryFeed(params: DiscoveryFeedParams) {
  return useQuery({
    queryKey: discoveryFeedQueryKey(params),
    queryFn: ({ signal }) => getDiscoveryFeed(params, signal),
  })
}
