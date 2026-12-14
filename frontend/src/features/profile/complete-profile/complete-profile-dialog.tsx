import { useEffect, useRef, useState } from 'react'
import { useWatch } from 'react-hook-form'

import { useZodForm } from '@/components/form'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import type { SessionUser } from '@/features/auth'

import {
  useMarkProfilePromptSeen,
  useUpdateProfile,
  useUploadProfilePhoto,
} from '../api/profile.queries'
import { ProfileAboutFields } from '../components/profile-about-fields'
import { profileAboutSchema } from '../components/profile-about.schema'
import { ProfilePhotoPicker } from '../components/profile-photo-picker'
import { usePhotoPreview } from '../components/use-photo-preview'

/** Montado só depois da sessão completa; mantém o estado aberto ao marcar o aviso como visto. */
export function CompleteProfileDialog({ user }: { user: SessionUser }) {
  const [open, setOpen] = useState(user.profilePromptPending)
  const marked = useRef(false)
  const mark = useMarkProfilePromptSeen()
  useEffect(() => {
    if (open && !marked.current) {
      marked.current = true
      mark.mutate()
    }
  }, [open, mark])

  return open ? <ProfilePrompt onClose={() => setOpen(false)} /> : null
}

function ProfilePrompt({ onClose }: { onClose: () => void }) {
  const photo = usePhotoPreview()
  const upload = useUploadProfilePhoto()
  const update = useUpdateProfile()
  const [savedPhoto, setSavedPhoto] = useState<Blob | null>(null)
  const form = useZodForm(profileAboutSchema, {
    defaultValues: { bio: '', genreIds: [] },
  })
  const bio = useWatch({ control: form.control, name: 'bio' })
  const genres = useWatch({ control: form.control, name: 'genreIds' })
  const pending = form.formState.isSubmitting
  const hasInput = Boolean(photo.file || bio.trim() || genres.length)
  const submit = form.handleSubmit(async (data) => {
    form.clearErrors()
    try {
      if (photo.file && photo.file !== savedPhoto) {
        await upload.mutateAsync(photo.file)
        setSavedPhoto(photo.file)
      }
      if (data.bio || data.genreIds.length) {
        await update.mutateAsync({
          bio: data.bio || null,
          genreIds: data.genreIds,
        })
      }
      onClose()
    } catch (error) {
      form.setError('root', {
        message:
          error instanceof Error
            ? error.message
            : 'Não foi possível salvar. Tente novamente.',
      })
    }
  })

  return (
    <Dialog
      open
      disablePointerDismissal={pending}
      onOpenChange={(next, eventDetails) => {
        if (pending) {
          eventDetails.cancel()

          return
        }
        if (!next) onClose()
      }}
    >
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto sm:max-w-lg"
        closeButtonDisabled={pending}
      >
        <DialogTitle>Complete seu perfil</DialogTitle>
        <DialogDescription>
          Adicione uma foto, conte um pouco sobre você e escolha seus gêneros.
          Tudo é opcional.
        </DialogDescription>
        <form className="flex flex-col gap-5" onSubmit={submit} noValidate>
          <div className="flex items-center gap-4">
            <ProfilePhotoPicker
              inputId="prompt-photo"
              previewUrl={photo.previewUrl}
              onChoose={photo.choose}
              disabled={pending}
            />
            <label
              className="cursor-pointer text-sm font-semibold text-brand-link"
              htmlFor="prompt-photo"
            >
              {photo.previewUrl ? 'Trocar foto' : 'Adicionar foto'}
            </label>
          </div>
          {photo.error ? (
            <p role="alert" className="text-sm text-destructive">
              {photo.error}
            </p>
          ) : null}
          {photo.resizing ? (
            <p role="status" className="text-sm text-muted-foreground">
              Preparando foto…
            </p>
          ) : null}
          <ProfileAboutFields form={form} disabled={pending} />
          {form.formState.errors.root ? (
            <p role="alert" className="text-sm text-destructive">
              {form.formState.errors.root.message}
            </p>
          ) : null}
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              type="button"
              onClick={onClose}
              disabled={pending}
            >
              Agora não
            </Button>
            <Button
              type="submit"
              disabled={pending || photo.resizing || !hasInput}
            >
              {pending ? 'Salvando…' : 'Salvar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
