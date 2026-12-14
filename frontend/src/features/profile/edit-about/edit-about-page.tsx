import { useNavigate } from 'react-router'

import { paths } from '@/app/router/paths'
import { useZodForm } from '@/components/form'
import { Button } from '@/components/ui/button'

import { useMyProfile, useUpdateProfile } from '../api/profile.queries'
import type { MyProfile } from '../api/profile.types'
import { ScreenHeader } from '../components/screen-header'
import { ProfileAboutFields } from '../components/profile-about-fields'
import { profileAboutSchema } from '../components/profile-about.schema'

export function EditAboutPage() {
  const profile = useMyProfile()

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pb-8">
      <ScreenHeader title="Sobre mim e gêneros" fallbackTo={paths.settings} />
      {profile.data ? (
        <EditAboutForm profile={profile.data} />
      ) : profile.isError ? (
        <div role="alert" className="flex flex-col gap-3">
          <p>{profile.error.message}</p>
          <Button
            onClick={() => profile.refetch()}
            disabled={profile.isFetching}
          >
            Tentar novamente
          </Button>
        </div>
      ) : (
        <p role="status">Carregando seu perfil…</p>
      )}
    </div>
  )
}

function EditAboutForm({ profile }: { profile: MyProfile }) {
  const navigate = useNavigate()
  const update = useUpdateProfile()
  const form = useZodForm(profileAboutSchema, {
    defaultValues: {
      bio: profile.bio ?? '',
      genreIds: profile.genres.map((genre) => genre.id),
    },
  })
  const submit = form.handleSubmit(async (data) => {
    try {
      await update.mutateAsync({
        bio: data.bio || null,
        genreIds: data.genreIds,
      })
      navigate(`${paths.profile}?aba=sobre`)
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
    <form className="flex flex-col gap-5" onSubmit={submit} noValidate>
      <ProfileAboutFields form={form} disabled={form.formState.isSubmitting} />
      {form.formState.errors.root ? (
        <p role="alert" className="text-sm text-destructive">
          {form.formState.errors.root.message}
        </p>
      ) : null}
      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? 'Salvando…' : 'Salvar'}
      </Button>
    </form>
  )
}
