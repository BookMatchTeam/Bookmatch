import { MessageCircle } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'

import type { BookFeedItem } from '../discovery.types'
import { getFirstName } from '../feed-item-format'
import { ShelfScene } from './shelf-scene'

interface MatchDialogProps {
  /** Livro curtido que gerou o match; `null` fecha o modal. */
  item: BookFeedItem | null
  onClose: () => void
  onStartChat: (item: BookFeedItem) => void
}

export function MatchDialog({ item, onClose, onStartChat }: MatchDialogProps) {
  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
      {item?.mutualLike ? (
        <MatchContent
          item={item}
          mutualLike={item.mutualLike}
          onStartChat={onStartChat}
        />
      ) : null}
    </Dialog>
  )
}

function MatchContent({
  item,
  mutualLike,
  onStartChat,
}: {
  item: BookFeedItem
  mutualLike: NonNullable<BookFeedItem['mutualLike']>
  onStartChat: (item: BookFeedItem) => void
}) {
  const ownerFirstName = getFirstName(item.owner.name)

  return (
    <DialogContent
      className="top-0 left-0 flex h-svh max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none bg-primary px-6 pt-14 pb-8 text-primary-foreground ring-0 sm:top-1/2 sm:left-1/2 sm:h-auto sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl"
      showCloseButton={false}
    >
      <p className="text-center text-xs font-semibold tracking-widest text-brand-sky uppercase">
        Vocês se curtiram
      </p>
      <DialogTitle className="mt-2 text-center text-4xl leading-tight font-bold tracking-tight">
        Deu match!
      </DialogTitle>
      <DialogDescription className="mx-auto mt-3 max-w-75 text-center text-base leading-normal text-primary-foreground/80">
        Você curtiu{' '}
        <strong className="font-semibold text-primary-foreground">
          {item.title}
        </strong>
        , de {ownerFirstName}, e {ownerFirstName} curtiu{' '}
        <strong className="font-semibold text-primary-foreground">
          {mutualLike.bookTitle}
        </strong>
        , da sua estante.
      </DialogDescription>

      <ShelfScene className="mt-9 h-82.5 shrink-0 rounded-3xl bg-brand-mint">
        <img
          className="h-37 w-28 shrink-0 origin-bottom-right -rotate-6 rounded-xl border-4 border-white object-cover shadow-lg"
          src={item.photos[0]}
          alt=""
        />
        <img
          className="relative z-1 -mx-1.5 -mb-4.5 h-13.5 w-20 shrink-0"
          src="/illustrations/cat-on-shelf.svg"
          alt=""
        />
        <img
          className="h-37 w-28 shrink-0 origin-bottom-left rotate-6 rounded-xl border-4 border-white object-cover shadow-lg"
          src={mutualLike.bookPhoto}
          alt=""
        />
      </ShelfScene>

      <div className="mt-auto flex flex-col gap-3 pt-8">
        <Button
          className="h-13 rounded-xl bg-primary-foreground text-base font-semibold text-primary hover:bg-primary-foreground/90"
          onClick={() => onStartChat(item)}
        >
          <MessageCircle className="size-4.5" strokeWidth={2.2} />
          Conversar com {ownerFirstName}
        </Button>
        <DialogClose
          render={
            <Button
              className="h-13 rounded-xl border-primary-foreground/30 bg-transparent text-base text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground dark:bg-transparent"
              variant="outline"
            />
          }
        >
          Continuar descobrindo
        </DialogClose>
      </div>
    </DialogContent>
  )
}
