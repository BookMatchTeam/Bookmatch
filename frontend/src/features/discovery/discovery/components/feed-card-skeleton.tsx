import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

/** Formato do card do feed enquanto os dados carregam. */
export function FeedCardSkeleton() {
  return (
    <div
      className="absolute inset-x-4 top-0 bottom-3.5"
      role="status"
      aria-label="Carregando sugestões"
    >
      <Card className="h-full gap-0 rounded-3xl py-0 ring-border">
        <Skeleton className="min-h-0 flex-1 rounded-none" />
        <CardContent className="flex flex-none flex-col gap-2 px-5 pt-4 pb-4.5">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="mt-1 h-7 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
          <div className="flex items-center gap-2.5 pt-2">
            <Skeleton className="size-9 rounded-full" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-3.5 w-1/3" />
              <Skeleton className="h-3.5 w-2/3" />
            </div>
            <Skeleton className="size-11 rounded-full" />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
