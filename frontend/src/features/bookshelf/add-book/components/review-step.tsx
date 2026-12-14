import { Camera } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/user-avatar'
import { cn } from '@/lib/utils'

import { getFirstName } from '../../lib/person'
import { shareTypeDotClassNames, shareTypeLabels } from '../../lib/share-type'
import { mockAudienceLabel, mockDeliveryPlaces } from '../add-book.mock-data'
import { bookConditionLabels, type AddBookFormValues } from '../add-book.schema'
import type { BookPhoto } from '../add-book.types'
import { StepHeader } from './step-header'

interface ReviewStepProps {
  values: AddBookFormValues
  photos: BookPhoto[]
  user: { id: string; name: string }
  isPublishing: boolean
  publishError?: string
  onBack: () => void
  onEdit: () => void
  onPublish: () => void
}

export function ReviewStep({
  values,
  photos,
  user,
  isPublishing,
  publishError,
  onBack,
  onEdit,
  onPublish,
}: ReviewStepProps) {
  const [mainType] = values.shareTypes
  const place = mockDeliveryPlaces.find((option) => option.id === values.placeId)
  const shareSummary = values.shareTypes
    .map((type) =>
      type === 'loan'
        ? `Empréstimo por ${values.loanDays} dias`
        : shareTypeLabels[type],
    )
    .join(' · ')
  const location = [
    place?.neighborhood,
    bookConditionLabels[values.condition].toLocaleLowerCase('pt-BR'),
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <section className="flex h-full flex-col" aria-label="Revisar o livro">
      <StepHeader step={3} total={3} label="Revisar" onBack={onBack} />

      <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-5 pt-4.5 pb-6">
        <p className="text-base text-secondary-foreground dark:text-muted-foreground">
          Assim o seu livro vai aparecer para outros leitores:
        </p>

        <article className="overflow-hidden rounded-3xl border shadow-xl shadow-primary/8">
          <div className="relative h-57.5 bg-brand-mint">
            <img
              className="absolute inset-0 size-full object-cover"
              src={photos[0]?.src}
              alt={`Sua foto de ${values.title}`}
            />
            <div className="absolute inset-x-0 top-0 h-20 bg-linear-to-b from-shelf-board/40 to-transparent" />
            <div className="absolute inset-x-3.5 top-2.5 flex gap-1" aria-hidden="true">
              {photos.map((photo, index) => (
                <span
                  className={cn(
                    'h-0.75 flex-1 rounded-full',
                    index === 0 ? 'bg-white' : 'bg-white/45',
                  )}
                  key={photo.id}
                />
              ))}
            </div>
            {mainType ? (
              <span className="absolute top-5.5 left-3.5 flex h-6.5 items-center gap-1.5 rounded-full bg-card px-3 text-sm font-semibold text-card-foreground">
                <span
                  className={cn(
                    'size-2 rounded-full',
                    shareTypeDotClassNames[mainType],
                  )}
                />
                {values.shareTypes.map((type) => shareTypeLabels[type]).join(' · ')}
              </span>
            ) : null}
            <span className="absolute bottom-2.5 left-2.5 flex h-6.5 items-center gap-1.5 rounded-full bg-shelf-board/80 px-2.5 text-xs font-medium text-white">
              <Camera className="size-3.5" aria-hidden="true" />
              Foto de {getFirstName(user.name)} · 1/{photos.length}
            </span>
          </div>
          <div className="flex flex-col px-4 pt-3.5 pb-4">
            <h2 className="text-xl font-semibold tracking-tight">{values.title}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{values.author}</p>
            <div className="mt-3 flex items-center gap-2.5">
              <UserAvatar name={user.name} colorSeed={user.id} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-semibold">{user.name}</span>
                <span className="truncate text-sm text-muted-foreground">
                  {location}
                </span>
              </span>
            </div>
          </div>
        </article>

        <dl>
          <div className="flex items-center gap-3 border-b border-muted py-3">
            <div className="flex flex-1 flex-col gap-0.5">
              <dt className="text-sm text-muted-foreground">Compartilhar como</dt>
              <dd className="text-base font-medium">{shareSummary}</dd>
            </div>
            <Button
              className="h-11 px-1.5 text-sm font-semibold text-brand-link"
              variant="link"
              onClick={onEdit}
              aria-label="Editar como compartilhar"
            >
              Editar
            </Button>
          </div>
          <div className="flex flex-col gap-0.5 border-b border-muted py-3">
            <dt className="text-sm text-muted-foreground">Quem vê</dt>
            <dd className="text-base font-medium">{mockAudienceLabel}</dd>
          </div>
        </dl>
      </div>

      <div className="flex-none border-t border-muted px-5 pt-3 pb-6">
        {publishError ? (
          <p className="mb-3 text-sm text-destructive" role="alert">
            Não foi possível publicar. {publishError}
          </p>
        ) : null}
        <Button
          className="h-13 w-full rounded-xl text-base font-semibold"
          onClick={onPublish}
          disabled={isPublishing}
        >
          {isPublishing ? 'Publicando…' : 'Publicar na estante'}
        </Button>
      </div>
    </section>
  )
}
