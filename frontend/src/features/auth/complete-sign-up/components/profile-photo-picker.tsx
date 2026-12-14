import { Camera, Plus } from 'lucide-react'
import { useRef } from 'react'

interface ProfilePhotoPickerProps {
  /** Id do input de arquivo, para um `<label>` de texto abrir a mesma escolha. */
  inputId: string
  previewUrl: string | null
  onChoose: (file: File | undefined) => void
  disabled?: boolean
}

/** Círculo com câmera, ou com a prévia da foto, que abre a escolha da foto. */
export function ProfilePhotoPicker({
  inputId,
  previewUrl,
  onChoose,
  disabled,
}: ProfilePhotoPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <>
      <input
        ref={inputRef}
        id={inputId}
        className="sr-only"
        type="file"
        accept="image/*"
        tabIndex={-1}
        aria-hidden="true"
        disabled={disabled}
        onChange={(event) => {
          onChoose(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <button
        className="relative flex size-18 flex-none cursor-pointer items-center justify-center rounded-full border-[1.5px] border-dashed border-auth-border bg-auth-page-surface p-0 text-auth-accent transition focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-auth-focus-outline disabled:cursor-default disabled:opacity-60"
        type="button"
        aria-label={
          previewUrl
            ? 'Trocar a foto do perfil (opcional)'
            : 'Adicionar foto do perfil (opcional)'
        }
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        {previewUrl ? (
          <img
            className="size-full rounded-full object-cover"
            src={previewUrl}
            alt=""
          />
        ) : (
          <Camera className="size-6.5" strokeWidth={1.8} aria-hidden="true" />
        )}
        <span className="absolute -right-0.5 -bottom-0.5 flex size-7 items-center justify-center rounded-full border-2 border-auth-card bg-auth-primary text-white">
          <Plus className="size-3.5" strokeWidth={2.6} aria-hidden="true" />
        </span>
      </button>
    </>
  )
}
