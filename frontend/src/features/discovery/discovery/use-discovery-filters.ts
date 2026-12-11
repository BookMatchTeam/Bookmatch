import { useSearchParams } from 'react-router'

import { discoveryFeeds, type DiscoveryFeed } from './discovery.types'

export const distanceOptionsKm = [1, 3, 5, 10] as const

export type DistanceKm = (typeof distanceOptionsKm)[number]

const defaultFeed: DiscoveryFeed = 'for-you'
const defaultDistanceKm: DistanceKm = 5

/** Nomes das abas na URL, em português como as rotas. */
const feedSlugs: Record<DiscoveryFeed, string> = {
  'for-you': 'para-voce',
  nearby: 'perto-de-mim',
  following: 'seguindo',
}

function parseFeed(slug: string | null): DiscoveryFeed {
  return discoveryFeeds.find((feed) => feedSlugs[feed] === slug) ?? defaultFeed
}

function parseDistance(value: string | null): DistanceKm {
  return (
    distanceOptionsKm.find((option) => String(option) === value) ??
    defaultDistanceKm
  )
}

/** Aba e distância do feed de descoberta, guardadas na URL. */
export function useDiscoveryFilters() {
  const [searchParams, setSearchParams] = useSearchParams()

  const feed = parseFeed(searchParams.get('aba'))
  const distanceKm = parseDistance(searchParams.get('distancia'))

  function update(name: string, value: string, defaultValue: string) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)

        if (value === defaultValue) next.delete(name)
        else next.set(name, value)

        return next
      },
      { replace: true },
    )
  }

  return {
    feed,
    distanceKm,
    setFeed: (value: DiscoveryFeed) =>
      update('aba', feedSlugs[value], feedSlugs[defaultFeed]),
    setDistanceKm: (value: DistanceKm) =>
      update('distancia', String(value), String(defaultDistanceKm)),
  }
}
