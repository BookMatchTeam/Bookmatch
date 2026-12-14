import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'

import { paths } from '@/app/router/paths'
import { useZodForm } from '@/components/form'
import { useSession } from '@/features/auth'

import { addBookDefaultValues } from './add-book.mock-data'
import { usePublishBookMutation } from './add-book.queries'
import { addBookSchema, type AddBookFormValues } from './add-book.schema'
import type { BookPhoto } from './add-book.types'
import { CameraStep } from './components/camera-step'
import { DetailsStep } from './components/details-step'
import { PublishCelebration } from './components/publish-celebration'
import { ReviewStep } from './components/review-step'

type Step = 'photos' | 'details' | 'review' | 'done'

interface PublishedBook {
  title: string
  photo: string
  offeredCount: number
}

export function AddBookPage() {
  const navigate = useNavigate()
  const session = useSession()
  const publishMutation = usePublishBookMutation()
  const form = useZodForm(addBookSchema, { defaultValues: addBookDefaultValues })
  const nextPhotoId = useRef(0)
  const [step, setStep] = useState<Step>('photos')
  const [photos, setPhotos] = useState<BookPhoto[]>([])
  const [reviewed, setReviewed] = useState<AddBookFormValues | null>(null)
  const [published, setPublished] = useState<PublishedBook | null>(null)
  const user = session.data ?? { id: 'me', name: 'Você' }

  function addPhotos(sources: string[]) {
    setPhotos((current) => [
      ...current,
      ...sources.map((src) => ({ id: `photo-${nextPhotoId.current++}`, src })),
    ])
  }

  function publish() {
    if (!reviewed) return

    publishMutation.mutate(
      { ...reviewed, photos: photos.map((photo) => photo.src) },
      {
        onSuccess: ({ book, offeredCount }) => {
          setPublished({ title: book.title, photo: book.photo, offeredCount })
          setStep('done')
        },
      },
    )
  }

  function startOver() {
    form.reset(addBookDefaultValues)
    publishMutation.reset()
    setPhotos([])
    setReviewed(null)
    setPublished(null)
    setStep('photos')
  }

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col bg-background">
      {step === 'photos' ? (
        <CameraStep
          photos={photos}
          onAddPhotos={addPhotos}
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
          publishError={publishMutation.error?.message}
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
