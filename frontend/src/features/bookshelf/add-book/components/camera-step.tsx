import { Check, Image, X } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'

import { resizePhoto, UnreadablePhotoError } from '@/lib/resize-photo'
import { cn } from '@/lib/utils'

import { photoSlots, type BookPhotos, type PhotoSlot } from '../add-book.types'

const slotLabels: Record<PhotoSlot, string> = {
  cover: 'Capa',
  pages: 'Páginas',
  detail: 'Detalhe',
}

/** Instrução do espaço da vez (RN-22). */
const slotHints: Record<PhotoSlot, string> = {
  cover: 'Enquadre a capa inteira, com boa luz',
  pages: 'Agora uma página aberta, para mostrar o estado',
  detail: 'Algum detalhe? Dedicatória, marcas, lombada',
}

const doneHint = 'Pronto! Toque em Continuar'

/** Lado máximo da foto enviada à API (RN-25). */
const PHOTO_MAX_SIDE = 2048

interface CameraStepProps {
  photos: BookPhotos
  activeSlot: PhotoSlot | null
  onPhoto: (blob: Blob) => void
  onSelectSlot: (slot: PhotoSlot) => void
  onClose: () => void
  onContinue: () => void
}

export function CameraStep({
  photos,
  activeSlot,
  onPhoto,
  onSelectSlot,
  onClose,
  onContinue,
}: CameraStepProps) {
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const galleryInputRef = useRef<HTMLInputElement>(null)
  const [isReading, setIsReading] = useState(false)
  const [readError, setReadError] = useState<string | null>(null)
  const activePhoto = activeSlot ? photos[activeSlot] : undefined
  const canShoot = activeSlot !== null && !isReading
  // Capa e páginas são obrigatórias; o detalhe é opcional (RN-23).
  const canContinue = Boolean(photos.cover && photos.pages) && !isReading

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const [file] = Array.from(event.target.files ?? [])

    event.target.value = ''

    if (!file) return

    setIsReading(true)
    setReadError(null)

    try {
      onPhoto(await resizePhoto(file, { maxSide: PHOTO_MAX_SIDE }))
    } catch (error) {
      setReadError(
        error instanceof UnreadablePhotoError
          ? error.message
          : new UnreadablePhotoError().message,
      )
    } finally {
      setIsReading(false)
    }
  }

  return (
    <section
      className="flex h-full flex-col bg-camera text-white"
      aria-label="Fotos do livro"
    >
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {activePhoto ? (
          <img
            className="absolute inset-0 size-full object-cover"
            src={activePhoto.url}
            alt={`Foto atual: ${activeSlot ? slotLabels[activeSlot] : ''}`}
          />
        ) : null}
        <div className="absolute inset-0 bg-linear-to-b from-camera/55 via-transparent via-25% to-camera/60" />

        <div
          className="absolute inset-x-11 top-27.5 bottom-24"
          aria-hidden="true"
        >
          <span className="absolute top-0 left-0 size-8.5 rounded-tl-2xl border-t-3 border-l-3 border-white" />
          <span className="absolute top-0 right-0 size-8.5 rounded-tr-2xl border-t-3 border-r-3 border-white" />
          <span className="absolute bottom-0 left-0 size-8.5 rounded-bl-2xl border-b-3 border-l-3 border-white" />
          <span className="absolute right-0 bottom-0 size-8.5 rounded-br-2xl border-r-3 border-b-3 border-white" />
        </div>

        <div className="absolute inset-x-0 top-0 grid grid-cols-[2.75rem_1fr_2.75rem] items-start px-4 pt-3.5">
          <button
            className="flex size-11 items-center justify-center rounded-full bg-white/15 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none"
            type="button"
            onClick={onClose}
            aria-label="Fechar e voltar para a estante"
          >
            <X className="size-5" strokeWidth={2.4} />
          </button>
          <div className="flex h-11 flex-col items-center justify-center">
            <h1 className="text-base font-semibold">Novo livro</h1>
            <p className="text-xs text-white/75">Passo 1 de 3 · Fotos</p>
          </div>
        </div>

        <div className="absolute bottom-7 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
          {readError ? (
            <p
              className="rounded-full bg-destructive px-3.5 py-2 text-center text-sm font-medium text-white"
              role="alert"
            >
              {readError}
            </p>
          ) : null}
          <p
            className="flex h-9 items-center rounded-full bg-camera/80 px-3.5 text-sm font-medium whitespace-nowrap"
            aria-live="polite"
          >
            {isReading
              ? 'Preparando a foto…'
              : activeSlot
                ? slotHints[activeSlot]
                : doneHint}
          </p>
        </div>
      </div>

      <div className="flex flex-none flex-col gap-4.5 px-5 pt-4 pb-6.5">
        <ol className="flex justify-center gap-3.5" aria-label="Fotos do livro">
          {photoSlots.map((slot) => {
            const photo = photos[slot]
            const isCurrent = slot === activeSlot

            return (
              <li key={slot}>
                <button
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-lg text-xs font-medium text-white/75 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none',
                    isCurrent && 'text-white',
                  )}
                  type="button"
                  onClick={() => onSelectSlot(slot)}
                  disabled={!photo || isReading}
                  aria-pressed={isCurrent}
                  aria-label={
                    photo
                      ? `${slotLabels[slot]}, foto tirada. Toque para refazer`
                      : `${slotLabels[slot]}, sem foto`
                  }
                >
                  <span
                    className={cn(
                      'relative block h-20 w-16 overflow-hidden rounded-lg border-2 border-dashed border-white/35 bg-white/5',
                      isCurrent && 'border-white',
                      photo && !isCurrent && 'border-0',
                      photo && isCurrent && 'border-solid',
                    )}
                  >
                    {photo ? (
                      <>
                        <img
                          className="absolute inset-0 size-full object-cover"
                          src={photo.url}
                          alt=""
                        />
                        <span className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-like text-like-foreground">
                          <Check className="size-3" strokeWidth={3.4} />
                        </span>
                      </>
                    ) : null}
                  </span>
                  {slot === 'detail' && !photo ? 'Opcional' : slotLabels[slot]}
                </button>
              </li>
            )
          })}
        </ol>

        <div className="grid grid-cols-3 items-center">
          <button
            className="flex size-12 items-center justify-center justify-self-start rounded-xl border border-white/30 bg-white/8 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none disabled:opacity-40"
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            disabled={!canShoot}
            aria-label="Escolher da galeria"
          >
            <Image className="size-5" />
          </button>
          {/* Galeria: uma foto por vez, para o espaço da vez (RN-24). */}
          <input
            ref={galleryInputRef}
            className="sr-only"
            type="file"
            accept="image/*"
            tabIndex={-1}
            aria-hidden="true"
            onChange={handleFileChange}
          />
          <button
            className="size-19 justify-self-center rounded-full border-4 border-white p-1 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none disabled:opacity-40"
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            disabled={!canShoot}
            aria-label="Tirar foto"
          >
            <span className="block size-full rounded-full bg-white" />
          </button>
          {/* Câmera do aparelho, com a lente traseira (RN-24). */}
          <input
            ref={cameraInputRef}
            className="sr-only"
            type="file"
            accept="image/*"
            capture="environment"
            tabIndex={-1}
            aria-hidden="true"
            onChange={handleFileChange}
          />
          <button
            className="h-11 justify-self-end text-base font-semibold text-brand-sky focus-visible:underline focus-visible:outline-none disabled:opacity-40"
            type="button"
            onClick={onContinue}
            disabled={!canContinue}
          >
            Continuar
          </button>
        </div>
      </div>
    </section>
  )
}
