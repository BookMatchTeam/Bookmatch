import { useState } from 'react'
import { useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router'

import { paths } from '@/app/router/paths'
import { FormField, useZodForm } from '@/components/form'
import { Button } from '@/components/ui/button'
import { useSession, useChangeName, type SessionUser } from '@/features/auth'
import { buildApiUrl, isApiError } from '@/services/api'

import { useUploadProfilePhoto } from '../api/profile.queries'
import { ProfilePhotoPicker } from '../components/profile-photo-picker'
import { usePhotoPreview } from '../components/use-photo-preview'
import { ScreenHeader } from '../components/screen-header'
import { editIdentitySchema } from './edit-identity.schema'

export function EditIdentityPage() {
  const user = useSession().data

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pb-8">
      <ScreenHeader title="Foto e nome" fallbackTo={paths.settings} />
      {user ? <IdentityForm user={user} /> : <p role="status">Carregando…</p>}
    </div>
  )
}

function IdentityForm({ user }: { user: SessionUser }) {
  const navigate = useNavigate()
  const photo = usePhotoPreview()
  const upload = useUploadProfilePhoto()
  const rename = useChangeName()
  const [savedPhoto, setSavedPhoto] = useState<Blob | null>(null)
  const form = useZodForm(editIdentitySchema, {
    defaultValues: { name: user.name },
  })
  const name = useWatch({ control: form.control, name: 'name' })
  const pending = form.formState.isSubmitting
  const changed =
    (photo.file !== null && photo.file !== savedPhoto) ||
    name.trim() !== user.name
  const submit = form.handleSubmit(async (data) => {
    form.clearErrors()
    try {
      if (photo.file && photo.file !== savedPhoto) {
        await upload.mutateAsync(photo.file)
        setSavedPhoto(photo.file)
      }
      if (data.name !== user.name) await rename.mutateAsync(data.name)
      navigate(paths.settings)
    } catch (error) {
      form.setError(
        isApiError(error) && error.code === 'INVALID_NAME' ? 'name' : 'root',
        {
          message:
            error instanceof Error
              ? error.message
              : 'Não foi possível salvar. Tente novamente.',
        },
      )
    }
  })

  return (
    <form className="flex flex-col gap-5" onSubmit={submit} noValidate>
      <div className="flex flex-col items-center gap-3">
        <ProfilePhotoPicker
          inputId="identity-photo"
          previewUrl={
            photo.previewUrl ??
            (user.photoUrl ? buildApiUrl(user.photoUrl).toString() : null)
          }
          name={user.name}
          colorSeed={user.id}
          onChoose={photo.choose}
          disabled={pending}
        />
        <label
          className="cursor-pointer text-sm font-semibold text-brand-link"
          htmlFor="identity-photo"
        >
          Trocar foto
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
      <FormField
        control={form.control}
        name="name"
        label="Nome completo"
        autoComplete="name"
        disabled={pending}
      />
      {form.formState.errors.root ? (
        <p role="alert" className="text-sm text-destructive">
          {form.formState.errors.root.message}
        </p>
      ) : null}
      <Button type="submit" disabled={pending || photo.resizing || !changed}>
        {pending ? 'Salvando…' : 'Salvar'}
      </Button>
    </form>
  )
}
