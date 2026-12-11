import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router'

import { paths } from '@/app/router/paths'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { FeedCardSkeleton } from './components/feed-card-skeleton'
import { SwipeDeck } from './components/swipe-deck'
import { useDiscoveryFeed } from './discovery.queries'
import { discoveryFeeds, type DiscoveryFeed } from './discovery.types'
import { distanceOptionsKm, useDiscoveryFilters } from './use-discovery-filters'

const feedLabels: Record<DiscoveryFeed, string> = {
  'for-you': 'Para você',
  nearby: 'Perto de mim',
  following: 'Seguindo',
}

const maxDistanceKm = distanceOptionsKm[distanceOptionsKm.length - 1]

export function DiscoveryPage() {
  const navigate = useNavigate()
  const { feed, distanceKm, setFeed, setDistanceKm } = useDiscoveryFilters()
  const feedQuery = useDiscoveryFeed({ feed, maxDistanceKm: distanceKm })
  // A demonstração de curtir e pular toca só no primeiro feed da visita.
  const [introPending, setIntroPending] = useState(true)
  const endIntro = useCallback(() => setIntroPending(false), [])

  return (
    <Tabs
      className="mx-auto min-h-0 w-full max-w-md flex-1 gap-0"
      value={feed}
      onValueChange={(value) => setFeed(value as DiscoveryFeed)}
    >
      <TabsList className="h-auto w-full justify-start gap-2 overflow-x-auto rounded-none bg-transparent px-4 pt-0.5 pb-3 group-data-horizontal/tabs:h-auto">
        {discoveryFeeds.map((value) => (
          <TabsTrigger
            className="h-9 flex-none rounded-full border-border px-4 text-sm text-secondary-foreground data-active:border-transparent data-active:bg-primary data-active:font-semibold data-active:text-primary-foreground data-active:shadow-none dark:text-muted-foreground dark:data-active:border-transparent dark:data-active:bg-primary dark:data-active:text-primary-foreground"
            value={value}
            key={value}
          >
            {feedLabels[value]}
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent className="flex min-h-0 flex-col pt-1" value={feed}>
        {feedQuery.isPending ? (
          <>
            <div className="relative max-h-150 min-h-0 flex-1">
              <FeedCardSkeleton />
            </div>
            <div className="mt-1.5 flex h-12 flex-none items-center justify-center">
              <Skeleton className="h-4 w-56" />
            </div>
          </>
        ) : feedQuery.isError ? (
          <div
            className="mx-4 flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border p-6 text-center"
            role="alert"
          >
            <p className="text-base font-semibold">
              Não foi possível carregar as sugestões
            </p>
            <p className="text-sm text-muted-foreground">
              {feedQuery.error.message}
            </p>
            <Button
              onClick={() => feedQuery.refetch()}
              disabled={feedQuery.isFetching}
            >
              {feedQuery.isFetching ? 'Tentando…' : 'Tentar novamente'}
            </Button>
          </div>
        ) : (
          <SwipeDeck
            key={`${feed}-${distanceKm}`}
            items={feedQuery.data}
            playIntro={introPending}
            onIntroEnd={endIntro}
            widerDistanceKm={distanceKm < maxDistanceKm ? maxDistanceKm : undefined}
            onWidenDistance={() => setDistanceKm(maxDistanceKm)}
            onStartChat={() => navigate(paths.messages)}
          />
        )}
      </TabsContent>
    </Tabs>
  )
}
