import { Check, Plus, Sparkles } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import {
  Controller,
  useWatch,
  type UseFormReturn,
} from 'react-hook-form'

import { FormField } from '@/components/form'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { shareTypes, type ShareType } from '../../api/bookshelf.types'
import { shareTypeDotClassNames, shareTypeLabels } from '../../lib/share-type'
import { mockDeliveryPlaces } from '../add-book.mock-data'
import {
  bookConditionLabels,
  bookConditions,
  loanDurationsDays,
  type AddBookFormInput,
  type AddBookFormValues,
} from '../add-book.schema'
import type { BookPhoto } from '../add-book.types'
import { MAX_PHOTOS } from './camera-step'
import { StepHeader } from './step-header'

const shareTypeHints: Record<ShareType, string> = {
  loan: 'Volta para você',
  trade: 'Por outro livro',
  donation: 'Fica com a pessoa',
}

const placeOptions = mockDeliveryPlaces.map((place) => ({
  value: place.id,
  label: place.label,
}))

const fieldClassName = 'h-12 rounded-xl px-3.5 text-base md:text-base'
const labelClassName = 'text-sm font-semibold text-secondary-foreground'

type AddBookForm = UseFormReturn<AddBookFormInput, unknown, AddBookFormValues>

interface DetailsStepProps {
  form: AddBookForm
  photos: BookPhoto[]
  onBack: () => void
  onAddPhoto: () => void
  onReview: (values: AddBookFormValues) => void
}

export function DetailsStep({
  form,
  photos,
  onBack,
  onAddPhoto,
  onReview,
}: DetailsStepProps) {
  const selectedTypes = useWatch({ control: form.control, name: 'shareTypes' })

  return (
    <section className="flex h-full flex-col" aria-label="Detalhes do livro">
      <StepHeader step={2} total={3} label="Detalhes" onBack={onBack} />

      <form
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={form.handleSubmit(onReview)}
        noValidate
      >
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 pt-4.5 pb-6">
          <div className="flex gap-2.5">
            {photos.map((photo, index) => (
              <img
                className="h-20 w-16 rounded-lg object-cover"
                src={photo.src}
                alt={`Foto ${index + 1} do livro`}
                key={photo.id}
              />
            ))}
            {photos.length < MAX_PHOTOS ? (
              <button
                className="flex h-20 w-16 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-brand-teal/40 bg-brand-mint text-xs font-semibold text-secondary-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                type="button"
                onClick={onAddPhoto}
              >
                <Plus className="size-4.5" strokeWidth={2.4} aria-hidden="true" />
                Foto
              </button>
            ) : null}
          </div>

          <p className="-mt-1.5 flex items-start gap-2 rounded-lg bg-brand-mint px-3 py-2.5 text-sm leading-snug text-brand-teal">
            <Sparkles className="mt-0.5 size-4 flex-none" aria-hidden="true" />
            Reconhecemos o livro pela capa. Confira se está certo.
          </p>

          <div className="flex flex-col gap-3">
            <FormField
              control={form.control}
              name="title"
              label="Título"
              labelClassName={labelClassName}
              fieldClassName={fieldClassName}
              autoComplete="off"
            />
            <FormField
              control={form.control}
              name="author"
              label="Autor"
              labelClassName={labelClassName}
              fieldClassName={fieldClassName}
              autoComplete="off"
            />
          </div>

          <ChoiceGroup title="Estado do exemplar">
            <Controller
              control={form.control}
              name="condition"
              render={({ field }) => (
                <div className="flex flex-wrap gap-2">
                  {bookConditions.map((condition) => (
                    <Chip
                      pressed={field.value === condition}
                      onClick={() => field.onChange(condition)}
                      key={condition}
                    >
                      {bookConditionLabels[condition]}
                    </Chip>
                  ))}
                </div>
              )}
            />
          </ChoiceGroup>

          <ChoiceGroup
            title="Como quer compartilhar?"
            hint="Pode escolher mais de um."
          >
            <Controller
              control={form.control}
              name="shareTypes"
              render={({ field, fieldState }) => (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    {shareTypes.map((type) => {
                      const pressed = field.value.includes(type)

                      return (
                        <button
                          className={cn(
                            'relative flex h-22 flex-col justify-end gap-0.5 rounded-xl border bg-card px-2.5 py-3 text-left focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                            pressed && 'border-2 border-primary bg-brand-mint',
                          )}
                          type="button"
                          aria-pressed={pressed}
                          onClick={() =>
                            field.onChange(
                              pressed
                                ? field.value.filter((value) => value !== type)
                                : shareTypes.filter(
                                    (value) =>
                                      value === type || field.value.includes(value),
                                  ),
                            )
                          }
                          key={type}
                        >
                          <span
                            className={cn(
                              'absolute top-2.5 left-2.5 size-2.5 rounded-full',
                              shareTypeDotClassNames[type],
                            )}
                          />
                          <span
                            className={cn(
                              'absolute top-2 right-2 flex size-5 items-center justify-center rounded-md border-2 border-input bg-card',
                              pressed && 'border-0 bg-primary text-primary-foreground',
                            )}
                          >
                            {pressed ? (
                              <Check className="size-3" strokeWidth={3.4} />
                            ) : null}
                          </span>
                          <span className="text-sm font-semibold">
                            {shareTypeLabels[type]}
                          </span>
                          <span className="text-xs leading-tight text-muted-foreground">
                            {shareTypeHints[type]}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  {fieldState.error ? (
                    <p className="text-xs text-destructive" role="alert">
                      {fieldState.error.message}
                    </p>
                  ) : null}
                </>
              )}
            />
          </ChoiceGroup>

          {selectedTypes.includes('loan') ? (
            <ChoiceGroup title="Prazo do empréstimo">
              <Controller
                control={form.control}
                name="loanDays"
                render={({ field }) => (
                  <div className="flex flex-wrap gap-2">
                    {loanDurationsDays.map((days) => (
                      <Chip
                        pressed={field.value === days}
                        onClick={() => field.onChange(days)}
                        key={days}
                      >
                        {days} dias
                      </Chip>
                    ))}
                  </div>
                )}
              />
            </ChoiceGroup>
          ) : null}

          <FormField
            control={form.control}
            name="placeId"
            as="select"
            label="Onde você pode entregar"
            labelClassName="text-base font-semibold text-foreground"
            fieldClassName="h-13 rounded-xl px-3.5 text-base"
            options={placeOptions}
          />
        </div>

        <div className="flex-none border-t border-muted px-5 pt-3 pb-6">
          <Button
            className="h-13 w-full rounded-xl text-base font-semibold"
            type="submit"
          >
            Revisar
          </Button>
        </div>
      </form>
    </section>
  )
}

function ChoiceGroup({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children: ReactNode
}) {
  const titleId = useId()

  return (
    <div className="flex flex-col gap-2.5" role="group" aria-labelledby={titleId}>
      <h2 className="text-base font-semibold" id={titleId}>
        {title}
      </h2>
      {hint ? (
        <p className="-mt-1.5 text-sm text-muted-foreground">{hint}</p>
      ) : null}
      {children}
    </div>
  )
}

function Chip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      className={cn(
        'h-9.5 rounded-full border bg-card px-3.5 text-sm font-medium text-secondary-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none dark:text-muted-foreground',
        pressed &&
          'border-primary bg-primary text-primary-foreground dark:text-primary-foreground',
      )}
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
