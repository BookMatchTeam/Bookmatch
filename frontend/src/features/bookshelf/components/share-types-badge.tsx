import { cn } from '@/lib/utils'

import type { ShareType } from '../api/bookshelf.types'
import { describeShareTypes, shareTypeDotClassNames } from '../lib/share-type'

interface ShareTypesBadgeProps {
  types: readonly ShareType[]
  className?: string
}

/** Selo com um ponto colorido por forma e o texto delas, numa linha só. */
export function ShareTypesBadge({ types, className }: ShareTypesBadgeProps) {
  if (types.length === 0) return null

  return (
    <span
      className={cn(
        'flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-full bg-card font-semibold whitespace-nowrap text-card-foreground',
        className,
      )}
    >
      <span className="flex flex-none -space-x-0.5" aria-hidden="true">
        {types.map((type) => (
          <span
            className={cn(
              'size-2 rounded-full ring-2 ring-card',
              shareTypeDotClassNames[type],
            )}
            key={type}
          />
        ))}
      </span>
      <span className="truncate">{describeShareTypes(types)}</span>
    </span>
  )
}
