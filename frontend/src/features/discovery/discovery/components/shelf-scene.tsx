import type { PropsWithChildren } from 'react'

import { cn } from '@/lib/utils'

type ShelfSceneProps = PropsWithChildren<{ className?: string }>

/** Ilustração de prateleira: o conteúdo fica apoiado sobre a tábua. */
export function ShelfScene({ className, children }: ShelfSceneProps) {
  return (
    <div
      className={cn('flex flex-col justify-end overflow-hidden px-5', className)}
      aria-hidden="true"
    >
      <div className="flex items-end justify-center">{children}</div>
      <div className="-mx-5 h-2 flex-none bg-shelf-board" />
      <div className="h-4.5 flex-none" />
    </div>
  )
}

const spines = [
  'h-30 w-5.5 bg-listing-group',
  'h-37.5 w-6.5 bg-listing-donation',
  'h-26 w-4.5 bg-shelf-yellow',
  'h-34.5 w-6 bg-shelf-board',
  null,
  'h-32 w-5.5 bg-shelf-blue',
  'h-24 w-4.5 bg-listing-trade',
  'h-29 w-5.5 bg-listing-group',
] as const

/** Estante com lombadas coloridas e o gato deitado no meio dos livros. */
export function BookshelfWithCat() {
  return (
    <ShelfScene className="absolute inset-0">
      <div className="flex items-end gap-1">
        {spines.map((spine, index) =>
          spine ? (
            <div className={cn('rounded-sm', spine)} key={index} />
          ) : (
            <img
              className="relative z-1 mx-0.5 -mb-7 h-20 w-29.5"
              src="/illustrations/cat-on-shelf.svg"
              alt=""
              draggable={false}
              key={index}
            />
          ),
        )}
      </div>
    </ShelfScene>
  )
}
