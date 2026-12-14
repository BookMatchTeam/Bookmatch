import { Camera, Plus } from 'lucide-react'
import { useRef } from 'react'
import { UserAvatar } from '@/components/user-avatar'

interface ProfilePhotoPickerProps {
  /** Id do input de arquivo, para um `<label>` de texto abrir a mesma escolha. */
  inputId: string
  previewUrl: string | null
  onChoose: (file: File | undefined) => void
  disabled?: boolean
  name?: string
  colorSeed?: string
}

/** Círculo com câmera, ou com a prévia da foto, que abre a escolha da foto. */
export function ProfilePhotoPicker({
  inputId,
  previewUrl,
  onChoose,
  disabled,
  name,
  colorSeed,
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
        className="relative flex size-18 flex-none cursor-pointer items-center justify-center rounded-full border-[1.5px] border-dashed border-border bg-muted p-0 text-brand-teal transition focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ring disabled:cursor-default disabled:opacity-60"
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
        ) : name ? (
          <UserAvatar
            className="size-full"
            name={name}
            colorSeed={colorSeed ?? name}
          />
        ) : (
          <Camera className="size-6.5" strokeWidth={1.8} aria-hidden="true" />
        )}
        <span className="absolute -right-0.5 -bottom-0.5 flex size-7 items-center justify-center rounded-full border-2 border-background bg-primary text-white">
          <Plus className="size-3.5" strokeWidth={2.6} aria-hidden="true" />
        </span>
      </button>
    </>
  )
}
