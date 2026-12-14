import { Check, Image, X, Zap, ZapOff } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'

import { cn } from '@/lib/utils'

import { mockCameraShots } from '../add-book.mock-data'
import type { BookPhoto } from '../add-book.types'

export const MAX_PHOTOS = 3
/** Capa e páginas são obrigatórias; o detalhe é opcional. */
export const MIN_PHOTOS = 2

const slotLabels = ['Capa', 'Páginas', 'Detalhe'] as const

const hints = [
  'Enquadre a capa inteira, com boa luz',
  'Agora uma página aberta, para mostrar o estado',
  'Algum detalhe? Dedicatória, marcas, lombada',
  'Pronto! Toque em Continuar',
] as const

interface CameraStepProps {
  photos: BookPhoto[]
  onAddPhotos: (sources: string[]) => void
  onClose: () => void
  onContinue: () => void
}

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export function CameraStep({
  photos,
  onAddPhotos,
  onClose,
  onContinue,
}: CameraStepProps) {
  const galleryInputRef = useRef<HTMLInputElement>(null)
  const [flashOn, setFlashOn] = useState(false)
  const count = photos.length
  const isFull = count >= MAX_PHOTOS
  const viewfinder = mockCameraShots[Math.min(count, mockCameraShots.length - 1)]

  async function handleGalleryChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).slice(0, MAX_PHOTOS - count)

    event.target.value = ''

    if (files.length > 0) onAddPhotos(await Promise.all(files.map(readAsDataUrl)))
  }

  return (
    <section
      className="flex h-full flex-col bg-camera text-white"
      aria-label="Fotos do livro"
    >
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <img
          className="absolute inset-0 size-full object-cover"
          src={viewfinder}
          alt="Câmera mostrando o livro"
        />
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

        <div className="absolute inset-x-0 top-0 flex items-start justify-between px-4 pt-3.5">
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
          <button
            className="flex size-11 items-center justify-center rounded-full bg-white/15 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none"
            type="button"
            onClick={() => setFlashOn((on) => !on)}
            aria-pressed={flashOn}
            aria-label="Flash"
          >
            {flashOn ? (
              <Zap className="size-4.5" fill="currentColor" strokeWidth={2.2} />
            ) : (
              <ZapOff className="size-4.5" strokeWidth={2.2} />
            )}
          </button>
        </div>

        <p
          className="absolute bottom-7 left-1/2 flex h-9 -translate-x-1/2 items-center rounded-full bg-camera/80 px-3.5 text-sm font-medium whitespace-nowrap"
          aria-live="polite"
        >
          {hints[Math.min(count, hints.length - 1)]}
        </p>
      </div>

      <div className="flex flex-none flex-col gap-4.5 px-5 pt-4 pb-6.5">
        <ol className="flex justify-center gap-3.5" aria-label="Fotos tiradas">
          {slotLabels.map((label, index) => {
            const photo = photos[index]
            const isCurrent = index === count

            return (
              <li
                className={cn(
                  'flex flex-col items-center gap-1.5 text-xs font-medium text-white/75',
                  isCurrent && 'text-white',
                )}
                key={label}
              >
                <span
                  className={cn(
                    'relative h-20 w-16 overflow-hidden rounded-lg border-2 border-dashed border-white/35 bg-white/5',
                    isCurrent && 'border-white',
                    photo && 'border-0',
                  )}
                >
                  {photo ? (
                    <>
                      <img
                        className="absolute inset-0 size-full object-cover"
                        src={photo.src}
                        alt=""
                      />
                      <span className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-like text-like-foreground">
                        <Check className="size-3" strokeWidth={3.4} />
                      </span>
                    </>
                  ) : null}
                </span>
                {index === 2 && !photo ? 'Opcional' : label}
                <span className="sr-only">{photo ? ', foto tirada' : ''}</span>
              </li>
            )
          })}
        </ol>

        <div className="grid grid-cols-3 items-center">
          <button
            className="flex size-12 items-center justify-center justify-self-start rounded-xl border border-white/30 bg-white/8 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none disabled:opacity-40"
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            disabled={isFull}
            aria-label="Escolher da galeria"
          >
            <Image className="size-5" />
          </button>
          <input
            ref={galleryInputRef}
            className="sr-only"
            type="file"
            accept="image/*"
            multiple
            tabIndex={-1}
            aria-hidden="true"
            onChange={handleGalleryChange}
          />
          <button
            className="size-19 justify-self-center rounded-full border-4 border-white p-1 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none disabled:opacity-40"
            type="button"
            onClick={() => onAddPhotos([mockCameraShots[count]])}
            disabled={isFull}
            aria-label="Tirar foto"
          >
            <span className="block size-full rounded-full bg-white" />
          </button>
          <button
            className="h-11 justify-self-end text-base font-semibold text-brand-sky focus-visible:underline focus-visible:outline-none disabled:opacity-40"
            type="button"
            onClick={onContinue}
            disabled={count < MIN_PHOTOS}
          >
            Continuar
          </button>
        </div>
      </div>
    </section>
  )
}
