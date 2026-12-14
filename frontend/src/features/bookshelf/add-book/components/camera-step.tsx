import { Camera, Check, Image, X } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'

import {
  captureVideoFrame,
  resizePhoto,
  UnreadablePhotoError,
} from '@/lib/resize-photo'
import { cn } from '@/lib/utils'

import { photoSlots, type BookPhotos, type PhotoSlot } from '../add-book.types'
import { useCameraStream, type CameraStatus } from '../use-camera-stream'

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

/** Aviso no visor quando a câmera não está ao vivo. */
const cameraMessages: Partial<
  Record<CameraStatus, { title: string; detail: string; canRetry: boolean }>
> = {
  requesting: {
    title: 'Permita o acesso à câmera',
    detail: 'Assim você fotografa o livro sem sair do BookMatch.',
    canRetry: false,
  },
  denied: {
    title: 'A câmera está bloqueada',
    detail:
      'Libere a câmera nas permissões do navegador e toque em Tentar de novo, ou escolha uma foto da galeria.',
    canRetry: true,
  },
  'not-found': {
    title: 'Nenhuma câmera encontrada',
    detail: 'Escolha uma foto da galeria.',
    canRetry: true,
  },
  busy: {
    title: 'Não foi possível abrir a câmera',
    detail: 'Ela pode estar em uso por outro app. Feche-o e tente de novo.',
    canRetry: true,
  },
}

/** Tempo do clarão que confirma a foto tirada. */
const FLASH_MS = 150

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
  const [isFlashing, setIsFlashing] = useState(false)
  const {
    videoRef,
    status: cameraStatus,
    retry: retryCamera,
  } = useCameraStream()
  const isLive = cameraStatus === 'live'
  const cameraMessage = cameraMessages[cameraStatus]
  // Todos os espaços preenchidos: o visor mostra a última foto tirada.
  const lastPhoto = activeSlot ? undefined : photos.detail
  const canShoot = activeSlot !== null && !isReading
  // Capa e páginas são obrigatórias; o detalhe é opcional (RN-23).
  const canContinue = Boolean(photos.cover && photos.pages) && !isReading

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const [file] = Array.from(event.target.files ?? [])

    event.target.value = ''

    if (file) {
      await keepPhoto(() => resizePhoto(file, { maxSide: PHOTO_MAX_SIDE }))
    }
  }

  /**
   * Com a câmera ao vivo, captura o quadro do visor. Sem ela (permissão
   * negada ou navegador sem suporte), abre a câmera nativa do aparelho.
   */
  async function shoot() {
    const video = videoRef.current

    if (!isLive || !video) {
      cameraInputRef.current?.click()
      return
    }

    setIsFlashing(true)
    window.setTimeout(() => setIsFlashing(false), FLASH_MS)
    await keepPhoto(() =>
      captureVideoFrame(video, { maxSide: PHOTO_MAX_SIDE }),
    )
  }

  async function keepPhoto(read: () => Promise<Blob>) {
    setIsReading(true)
    setReadError(null)

    try {
      onPhoto(await read())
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
        <video
          ref={videoRef}
          className={cn(
            'absolute inset-0 size-full object-cover',
            (!isLive || lastPhoto) && 'invisible',
          )}
          autoPlay
          muted
          playsInline
          aria-label="Visor da câmera"
        />
        {lastPhoto ? (
          <img
            className="absolute inset-0 size-full object-cover"
            src={lastPhoto.url}
            alt="Última foto tirada"
          />
        ) : null}
        <div className="absolute inset-0 bg-linear-to-b from-camera/55 via-transparent via-25% to-camera/60" />
        <div
          className={cn(
            'pointer-events-none absolute inset-0 bg-white opacity-0 transition-opacity duration-150',
            isFlashing && 'opacity-70',
          )}
          aria-hidden="true"
        />

        {cameraMessage && !lastPhoto ? (
          <div
            className="absolute inset-x-14 top-1/2 flex -translate-y-1/2 flex-col items-center gap-2 text-center"
            role={cameraStatus === 'requesting' ? 'status' : 'alert'}
          >
            <Camera className="size-8 text-white/80" aria-hidden="true" />
            <p className="text-base font-semibold">{cameraMessage.title}</p>
            <p className="text-sm text-white/75">{cameraMessage.detail}</p>
            {cameraMessage.canRetry ? (
              <button
                className="mt-1 h-10 rounded-full bg-white/15 px-4 text-sm font-semibold transition-colors hover:bg-white/25 active:bg-white/35 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none"
                type="button"
                onClick={retryCamera}
              >
                Tentar de novo
              </button>
            ) : null}
          </div>
        ) : null}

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
            className="flex size-11 items-center justify-center rounded-full bg-white/15 transition-colors duration-150 hover:bg-white/25 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none active:bg-destructive/35 active:text-red-100"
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
            className="group size-19 justify-self-center rounded-full border-4 border-white p-1 transition-transform duration-100 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none active:scale-90 disabled:opacity-40 disabled:active:scale-100"
            type="button"
            onClick={shoot}
            disabled={!canShoot}
            aria-label="Tirar foto"
          >
            <span className="block size-full rounded-full bg-white transition-colors duration-100 group-active:bg-white/60 group-disabled:bg-white" />
          </button>
          {/* Alternativa sem o visor: câmera nativa do aparelho (RN-24). */}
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
            className="-mr-3 h-11 justify-self-end rounded-xl px-3 text-base font-semibold text-brand-sky transition-colors duration-150 hover:bg-brand-sky/10 focus-visible:bg-brand-sky/10 focus-visible:outline-none active:bg-brand-sky/20 disabled:opacity-40 disabled:hover:bg-transparent"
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
