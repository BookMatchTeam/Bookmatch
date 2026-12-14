import { Camera, Eye, MapPin, Pencil } from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { UserAvatar } from '@/components/user-avatar'

import { formatMonthYear } from '../../lib/profile-format'

interface ProfileHeroProps {
  name: string
  avatarSeed: string
  photoUrl: string | null
  onEditPhoto: () => void
  location: string
  /** Data ISO de criação da conta; sem ela, mostra um esqueleto. */
  memberSince?: string
  onEditProfile: () => void
}

/** Cartão de abertura do perfil: foto, nome, cidade e ações. */
export function ProfileHero({
  name,
  avatarSeed,
  photoUrl,
  onEditPhoto,
  location,
  memberSince,
  onEditProfile,
}: ProfileHeroProps) {
  return (
    <section className="flex flex-col items-center gap-3 rounded-3xl bg-brand-mint px-5 pt-6 pb-5 text-center">
      <button
        className="relative flex-none rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        type="button"
        aria-label="Trocar foto do perfil"
        onClick={onEditPhoto}
      >
        <UserAvatar
          className="size-24 text-3xl"
          name={name}
          colorSeed={avatarSeed}
          photoUrl={photoUrl}
        />
        <span className="absolute -right-0.5 -bottom-0.5 flex size-8 items-center justify-center rounded-full border-2 border-brand-mint bg-primary text-primary-foreground">
          <Camera className="size-4" aria-hidden="true" />
        </span>
      </button>

      <div className="flex flex-col items-center gap-1">
        <h2 className="text-2xl leading-tight font-semibold tracking-tight">
          {name}
        </h2>
        <p className="flex items-center gap-1.5 text-sm text-secondary-foreground/85 dark:text-muted-foreground">
          <MapPin className="size-4 text-brand-teal" aria-hidden="true" />
          {location}
        </p>
        {memberSince ? (
          <p className="text-sm text-muted-foreground">
            Na BookMatch desde {formatMonthYear(memberSince)}
          </p>
        ) : (
          <Skeleton className="mt-1 h-4 w-52" />
        )}
      </div>

      <div className="mt-1 grid w-full grid-cols-2 gap-2.5">
        <button
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          type="button"
          onClick={onEditProfile}
        >
          <Pencil className="size-4" aria-hidden="true" />
          Editar perfil
        </button>
        {/* TODO: mostrar o perfil público quando a spec de perfil existir. */}
        <button
          className="flex h-11 items-center justify-center gap-2 rounded-xl border bg-card px-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          type="button"
        >
          <Eye className="size-4" aria-hidden="true" />
          Como me veem
        </button>
      </div>
    </section>
  )
}
