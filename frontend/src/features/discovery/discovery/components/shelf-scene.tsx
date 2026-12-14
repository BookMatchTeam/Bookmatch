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
