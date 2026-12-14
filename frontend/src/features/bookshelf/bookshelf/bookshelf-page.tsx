import { useNavigate } from 'react-router'

import { paths } from '@/app/router/paths'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { useBookshelf } from '../api/bookshelf.queries'
import type { Bookshelf } from '../api/bookshelf.types'
import { pluralize } from '../lib/pluralize'
import { needsAttention } from './bookshelf-format'
import { HistoryTab } from './components/history-tab'
import { InProgressTab } from './components/in-progress-tab'
import { OfferedTab } from './components/offered-tab'
import { useBookshelfTab, type BookshelfTab } from './use-bookshelf-tab'

const triggerClassName =
  'h-10 gap-1.5 rounded-xl px-2 text-sm font-semibold text-secondary-foreground data-active:bg-card data-active:text-foreground data-active:shadow-sm dark:text-muted-foreground dark:data-active:border-transparent dark:data-active:bg-card'

export function BookshelfPage() {
  const navigate = useNavigate()
  const { tab, setTab } = useBookshelfTab()
  const bookshelfQuery = useBookshelf()

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col px-4 pt-1 pb-6 md:pt-4">
      <div className="px-1">
        <h1 className="text-3xl leading-tight font-semibold tracking-tight">
          Sua estante
        </h1>
        {bookshelfQuery.data ? (
          <p className="mt-1 text-sm text-muted-foreground">
            {describeShelf(bookshelfQuery.data)}
          </p>
        ) : (
          <Skeleton className="mt-2 h-4 w-52" />
        )}
      </div>

      {bookshelfQuery.isError ? (
        <div
          className="mt-6 flex flex-col items-center gap-3 rounded-3xl border p-6 text-center"
          role="alert"
        >
          <p className="text-base font-semibold">
            Não foi possível carregar sua estante
          </p>
          <p className="text-sm text-muted-foreground">
            {bookshelfQuery.error.message}
          </p>
          <Button
            onClick={() => bookshelfQuery.refetch()}
            disabled={bookshelfQuery.isFetching}
          >
            {bookshelfQuery.isFetching ? 'Tentando…' : 'Tentar novamente'}
          </Button>
        </div>
      ) : (
        <Tabs
          className="mt-4 gap-4"
          value={tab}
          onValueChange={(value) => setTab(value as BookshelfTab)}
        >
          <TabsList
            className="grid h-auto w-full grid-cols-[0.85fr_1.3fr_1fr] gap-1 rounded-2xl bg-muted p-1 group-data-horizontal/tabs:h-auto"
            aria-label="Seções da estante"
          >
            <TabsTrigger className={triggerClassName} value="offered">
              Ofereço
              {bookshelfQuery.data ? (
                <span className="text-xs text-muted-foreground">
                  {bookshelfQuery.data.offered.length}
                </span>
              ) : null}
            </TabsTrigger>
            <TabsTrigger className={triggerClassName} value="in-progress">
              Em andamento
              <PendingBadge data={bookshelfQuery.data} />
            </TabsTrigger>
            <TabsTrigger className={triggerClassName} value="history">
              Histórico
            </TabsTrigger>
          </TabsList>

          {bookshelfQuery.data ? (
            <>
              <TabsContent value="offered">
                <OfferedTab books={bookshelfQuery.data.offered} />
              </TabsContent>
              <TabsContent value="in-progress">
                <InProgressTab
                  activities={bookshelfQuery.data.activities}
                  onOpenChat={() => navigate(paths.messages)}
                />
              </TabsContent>
              <TabsContent value="history">
                <HistoryTab
                  history={bookshelfQuery.data.history}
                  stats={bookshelfQuery.data.stats}
                />
              </TabsContent>
            </>
          ) : (
            <BookshelfSkeleton />
          )}
        </Tabs>
      )}
    </div>
  )
}

function describeShelf(shelf: Bookshelf) {
  return [
    pluralize(shelf.offered.length, 'livro oferecido', 'livros oferecidos'),
    `${shelf.activities.length} em andamento`,
  ].join(' · ')
}

function PendingBadge({ data }: { data?: Bookshelf }) {
  const count = data?.activities.filter(needsAttention).length ?? 0

  if (count === 0) return null

  return (
    <span
      className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-notification px-1.25 text-xs font-bold text-notification-foreground"
      aria-label={pluralize(count, 'item precisa de você', 'itens precisam de você')}
    >
      {count}
    </span>
  )
}

function BookshelfSkeleton() {
  return (
    <div
      className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3"
      role="status"
      aria-label="Carregando sua estante"
    >
      {Array.from({ length: 4 }, (_, index) => (
        <div className="flex flex-col gap-2" key={index}>
          <Skeleton className="h-37.5 rounded-2xl" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3.5 w-1/2" />
        </div>
      ))}
    </div>
  )
}
