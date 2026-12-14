import { useState } from 'react'
import { useNavigate } from 'react-router'

import { paths } from '@/app/router/paths'
import { useZodForm } from '@/components/form'
import { useSession } from '@/features/auth'
import { isApiError } from '@/services/api'

import { addBookDefaultValues } from './add-book.defaults'
import { usePublishBookMutation } from './add-book.queries'
import { addBookSchema, type AddBookFormValues } from './add-book.schema'
import { CameraStep } from './components/camera-step'
import { DetailsStep } from './components/details-step'
import { PublishCelebration } from './components/publish-celebration'
import { ReviewStep } from './components/review-step'
import { useBookPhotos } from './use-book-photos'

type Step = 'photos' | 'details' | 'review' | 'done'

interface PublishedBook {
  title: string
  photo: string
  offeredCount: number
}

const PUBLISH_FALLBACK_ERROR = 'Não foi possível publicar. Tente de novo.'

/** A `message` da API, ou um texto genérico quando não houve resposta (RN-28). */
function describePublishError(error: Error | null) {
  if (!error) return undefined

  return isApiError(error) && error.status !== undefined
    ? error.message
    : PUBLISH_FALLBACK_ERROR
}

export function AddBookPage() {
  const navigate = useNavigate()
  const session = useSession()
  const publishMutation = usePublishBookMutation()
  const form = useZodForm(addBookSchema, { defaultValues: addBookDefaultValues })
  const bookPhotos = useBookPhotos()
  const [step, setStep] = useState<Step>('photos')
  const [reviewed, setReviewed] = useState<AddBookFormValues | null>(null)
  const [published, setPublished] = useState<PublishedBook | null>(null)
  const user = session.data ?? { id: 'me', name: 'Você' }
  const { photos } = bookPhotos

  function publish() {
    if (!reviewed) return

    // Numa falha, a pessoa continua na revisão com tudo preenchido (RN-28).
    publishMutation.mutate(
      { ...reviewed, photos },
      {
        onSuccess: ({ book, offeredCount }) => {
          setPublished({
            title: book.title,
            photo: photos.cover?.url ?? '',
            offeredCount,
          })
          setStep('done')
        },
      },
    )
  }

  function startOver() {
    form.reset(addBookDefaultValues)
    publishMutation.reset()
    bookPhotos.reset()
    setReviewed(null)
    setPublished(null)
    setStep('photos')
  }

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col bg-background">
      {step === 'photos' ? (
        <CameraStep
          photos={photos}
          activeSlot={bookPhotos.activeSlot}
          onPhoto={bookPhotos.put}
          onSelectSlot={bookPhotos.select}
          onClose={() => navigate(paths.bookshelf)}
          onContinue={() => setStep('details')}
        />
      ) : null}

      {step === 'details' ? (
        <DetailsStep
          form={form}
          photos={photos}
          onBack={() => setStep('photos')}
          onAddPhoto={() => setStep('photos')}
          onReview={(values) => {
            setReviewed(values)
            setStep('review')
          }}
        />
      ) : null}

      {step === 'review' && reviewed ? (
        <ReviewStep
          values={reviewed}
          photos={photos}
          user={user}
          isPublishing={publishMutation.isPending}
          publishError={describePublishError(publishMutation.error)}
          onBack={() => setStep('details')}
          onEdit={() => setStep('details')}
          onPublish={publish}
        />
      ) : null}

      {step === 'done' && published ? (
        <PublishCelebration
          title={published.title}
          photo={published.photo}
          offeredCount={published.offeredCount}
          onSeeShelf={() => navigate(paths.bookshelf)}
          onAddAnother={startOver}
        />
      ) : null}
    </div>
  )
}
