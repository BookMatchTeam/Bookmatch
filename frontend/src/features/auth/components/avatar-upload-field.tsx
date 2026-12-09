import { useState, type ChangeEvent } from 'react'
import { Camera } from 'lucide-react'

import {
  ACCEPTED_AVATAR_TYPES,
  MAX_AVATAR_SIZE_MB,
  validateAvatar,
} from '@/features/auth/lib/validate-avatar'

export function AvatarUploadField() {
  const [photoName, setPhotoName] = useState('')
  const [photoError, setPhotoError] = useState('')

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]

    setPhotoName('')
    setPhotoError('')

    if (!file) return

    const error = validateAvatar(file)

    if (error) {
      event.target.value = ''
      setPhotoError(error)
      return
    }

    setPhotoName(file.name)
  }

  return (
    <div className="grid gap-2">
      <label className="group relative flex cursor-pointer items-center gap-3.5">
        <span className="flex size-16 flex-none items-center justify-center rounded-full border-[1.5px] border-dashed border-auth-border bg-auth-soft-surface text-auth-accent transition group-hover:bg-auth-soft-hover group-focus-within:outline-2 group-focus-within:outline-offset-2 group-focus-within:outline-auth-focus">
          <Camera aria-hidden="true" className="size-6" strokeWidth={1.8} />
        </span>
        <span className="flex min-w-0 flex-col gap-[3px]">
          <span className="text-[15px] font-semibold text-auth-link">
            {photoName ? 'Trocar foto' : 'Adicionar foto'}
          </span>
          <span className="truncate text-[13px] text-auth-muted">
            {photoName ||
              `Opcional · JPG ou PNG, até ${MAX_AVATAR_SIZE_MB} MB`}
          </span>
        </span>
        <input
          className="sr-only"
          type="file"
          name="photo"
          accept={ACCEPTED_AVATAR_TYPES.join(',')}
          onChange={handlePhotoChange}
          aria-describedby={photoError ? 'photo-error' : undefined}
          aria-invalid={photoError ? true : undefined}
        />
      </label>
      {photoError ? (
        <p className="m-0 text-xs text-auth-danger" id="photo-error" role="alert">
          {photoError}
        </p>
      ) : null}
    </div>
  )
}
