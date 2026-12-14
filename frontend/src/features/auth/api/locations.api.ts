import { apiClient } from '@/services/api'

import type { City, State } from './locations.types'

export function listStates(signal?: AbortSignal) {
  return apiClient.get<State[]>('api/states', { signal })
}

export function searchCities(
  { search, state }: { search: string; state: string },
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({ search, state })

  return apiClient.get<City[]>(`api/cities?${query.toString()}`, { signal })
}
