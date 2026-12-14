import { Skeleton } from '@/components/ui/skeleton'

export function ConversationListSkeleton() {
  return (
    <div role="status" aria-label="Carregando conversas">
      {Array.from({ length: 5 }, (_, index) => (
        <div className="flex items-center gap-3.5 px-5 py-3" key={index}>
          <Skeleton className="h-16 w-11.5 flex-none rounded-md" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-3.5 w-5/6" />
          </div>
        </div>
      ))}
    </div>
  )
}
