import { mockFeedItems, mockFollowedOwnerIds } from './discovery.mock-data'
import type {
  DiscoveryFeed,
  DiscoveryFeedParams,
  FeedItem,
} from './discovery.types'

/** Atraso simulado, para a tela mostrar o estado de carregamento. */
const MOCK_LATENCY_MS = 900

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(resolve, ms)

    signal?.addEventListener('abort', () => {
      clearTimeout(timeout)
      reject(signal.reason)
    })
  })
}

function selectFeed(feed: DiscoveryFeed, maxDistanceKm: number): FeedItem[] {
  const items = mockFeedItems.filter((item) => item.distanceKm <= maxDistanceKm)

  switch (feed) {
    case 'nearby':
      return items.toSorted((a, b) => a.distanceKm - b.distanceKm)
    case 'following':
      return items.filter(
        (item) => item.kind === 'book' && mockFollowedOwnerIds.has(item.owner.id),
      )
    default:
      return items
  }
}

/**
 * Busca os cards do feed de descoberta.
 *
 * TODO: trocar pelos dados do `apiClient` quando o backend expuser a rota do
 * feed. Por enquanto devolve dados de exemplo.
 */
export async function getDiscoveryFeed(
  { feed, maxDistanceKm }: DiscoveryFeedParams,
  signal?: AbortSignal,
): Promise<FeedItem[]> {
  await wait(MOCK_LATENCY_MS, signal)

  return selectFeed(feed, maxDistanceKm)
}
