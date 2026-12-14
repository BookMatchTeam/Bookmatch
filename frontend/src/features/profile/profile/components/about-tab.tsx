import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'

import type { MyProfile } from '../../api/profile.types'

interface AboutTabProps {
  profile: MyProfile
  onEditAbout: () => void
}

/** Aba Sobre: bio, gêneros e a lista Quero ler. */
export function AboutTab({ profile, onEditAbout }: AboutTabProps) {
  return (
    <div className="flex flex-col gap-7 pt-2">
      <Section
        title="Sobre mim"
        action={
          <SectionAction onClick={onEditAbout}>
            {profile.bio ? 'Editar' : 'Adicionar'}
          </SectionAction>
        }
      >
        <p className="whitespace-pre-wrap text-base leading-relaxed text-secondary-foreground/85 dark:text-muted-foreground">
          {profile.bio ?? 'Você ainda não contou nada sobre você.'}
        </p>
      </Section>

      <Section
        title="Gêneros que eu curto"
        action={
          <SectionAction onClick={onEditAbout}>
            {profile.genres.length ? 'Editar' : 'Escolher'}
          </SectionAction>
        }
      >
        {profile.genres.length === 0 ? (
          <p className="text-base text-muted-foreground">
            Você ainda não escolheu nenhum gênero.
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {profile.genres.map((genre) => (
              <li
                className="flex h-9 items-center rounded-full border border-brand-teal bg-brand-mint px-3.5 text-sm font-medium"
                key={genre.id}
              >
                {genre.name}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section
        title="Quero ler"
        // TODO: abrir a lista completa quando a spec de perfil existir.
        action={<SectionAction>Ver todos</SectionAction>}
      >
        <ul className="-mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          {profile.wishlist.map((book) => (
            <li className="flex-none" key={book.id}>
              <img
                className="h-22 w-16 rounded-lg bg-brand-mint object-cover"
                src={book.photo}
                alt={book.title}
                title={book.title}
                loading="lazy"
              />
            </li>
          ))}
          <li className="flex-none">
            {/* TODO: buscar um livro para a lista quando a spec existir. */}
            <button
              className="flex h-22 w-16 items-center justify-center rounded-lg border-[1.5px] border-dashed border-brand-teal/50 bg-brand-mint/50 text-brand-teal transition-colors hover:bg-brand-mint focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              type="button"
              aria-label="Adicionar livro ao Quero ler"
            >
              <Plus className="size-6" aria-hidden="true" />
            </button>
          </li>
        </ul>
        <p className="text-sm text-muted-foreground">
          Quando alguém perto oferecer um desses, ele aparece primeiro no seu
          Descobrir.
        </p>
      </Section>
    </div>
  )
}

function Section({
  title,
  action,
  children,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  )
}

function SectionAction({
  onClick,
  children,
}: {
  onClick?: () => void
  children: ReactNode
}) {
  return (
    <button
      className="rounded-md text-sm font-semibold text-brand-link hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      type="button"
      onClick={onClick}
    >
      {children}
    </button>
  )
}
