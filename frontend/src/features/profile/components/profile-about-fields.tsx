import { useWatch, type UseFormReturn } from 'react-hook-form'

import { FormField } from '@/components/form'
import { Button } from '@/components/ui/button'

import { useGenres } from '../api/profile.queries'
import type {
  ProfileAboutData,
  ProfileAboutInput,
} from './profile-about.schema'

export function ProfileAboutFields({
  form,
  disabled,
}: {
  form: UseFormReturn<ProfileAboutInput, unknown, ProfileAboutData>
  disabled?: boolean
}) {
  const genres = useGenres()
  const bio = useWatch({ control: form.control, name: 'bio' })
  const ids = useWatch({ control: form.control, name: 'genreIds' })

  return (
    <>
      <FormField
        control={form.control}
        name="bio"
        as="textarea"
        label="Sobre mim"
        rows={4}
        description={`${[...bio.trim()].length}/300`}
        disabled={disabled}
        placeholder="Conte um pouco sobre você e suas leituras"
      />
      <FormField
        control={form.control}
        name="genreIds"
        as="checkbox-group"
        label="Gêneros que eu curto"
        description={`${ids.length}/5 escolhidos`}
        disabled={disabled || !genres.data}
        options={(genres.data ?? []).map((genre) => ({
          value: genre.id,
          label: genre.name,
          disabled: ids.length >= 5 && !ids.includes(genre.id),
        }))}
      />
      {genres.isPending ? (
        <p role="status" className="text-sm text-muted-foreground">
          Carregando gêneros…
        </p>
      ) : null}
      {genres.isError ? (
        <div
          role="alert"
          className="flex flex-col gap-2 text-sm text-destructive"
        >
          <p>{genres.error.message}</p>
          <Button
            type="button"
            variant="outline"
            disabled={genres.isFetching}
            onClick={() => genres.refetch()}
          >
            Tentar novamente
          </Button>
        </div>
      ) : null}
    </>
  )
}
