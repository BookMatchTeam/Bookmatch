import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { UserAvatar } from '@/components/user-avatar'
import { buildApiUrl } from '@/services/api'

import type { LoanRequester } from '../../api/loans.types'
import { memberSince } from '../../lib/request-format'

export function RequesterProfileDialog({
  person,
  onClose,
}: {
  person: LoanRequester | null
  onClose: () => void
}) {
  return (
    <Dialog
      open={person !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {person ? (
        <DialogContent className="max-h-4/5 overflow-y-auto rounded-3xl p-6 sm:max-w-lg">
          <DialogHeader>
            <UserAvatar
              className="mb-2 size-16 text-xl"
              name={person.name}
              colorSeed={person.id}
              photoUrl={
                person.photoUrl ? buildApiUrl(person.photoUrl).toString() : null
              }
            />
            <DialogTitle className="text-xl">{person.name}</DialogTitle>
            <DialogDescription>
              {person.city.name}, {person.city.uf}
              <br />
              Na BookMatch desde {memberSince(person.memberSince)}
            </DialogDescription>
          </DialogHeader>
          {person.bio ? (
            <section className="flex flex-col gap-2">
              <h2 className="font-semibold">Sobre mim</h2>
              <p className="leading-relaxed break-words whitespace-pre-wrap text-muted-foreground">
                {person.bio}
              </p>
            </section>
          ) : null}
          {person.genres.length ? (
            <section className="flex flex-col gap-2">
              <h2 className="font-semibold">Gêneros favoritos</h2>
              <ul className="flex flex-wrap gap-2">
                {person.genres.map((genre) => (
                  <li
                    className="rounded-full bg-brand-mint px-3 py-1 text-sm text-brand-pine"
                    key={genre.id}
                  >
                    {genre.name}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </DialogContent>
      ) : null}
    </Dialog>
  )
}
