import { useQuery } from '@tanstack/react-query'

import { listStates, searchCities } from './locations.api'

/** A busca de cidades só começa com este número de caracteres (RN-24). */
export const CITY_SEARCH_MIN_LENGTH = 2

const locationsQueryKey = ['locations'] as const

/** Estados e cidades só mudam por migration: não precisam ser recarregados. */
const locationsStaleTime = Number.POSITIVE_INFINITY

export function useStates() {
  return useQuery({
    queryKey: [...locationsQueryKey, 'states'],
    queryFn: ({ signal }) => listStates(signal),
    staleTime: locationsStaleTime,
  })
}

/** Busca as cidades de um estado pelo nome (RN-22). */
export function useCitySearch(search: string, state: string) {
  return useQuery({
    queryKey: [...locationsQueryKey, 'cities', state, search],
    queryFn: ({ signal }) => searchCities({ search, state }, signal),
    enabled: state !== '' && search.length >= CITY_SEARCH_MIN_LENGTH,
    staleTime: locationsStaleTime,
  })
}
