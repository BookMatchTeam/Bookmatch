import { Star } from 'lucide-react'
import type { ReactNode } from 'react'

import type { MyProfile } from '../../api/profile.types'
import {
  averageRating,
  countRatings,
  formatPercent,
  formatRating,
  pluralize,
} from '../../lib/profile-format'

/** Os três números do perfil: livros, nota média e devoluções no prazo. */
export function ProfileStats({ profile }: { profile: MyProfile }) {
  const average = averageRating(profile.ratings)
  const ratingCount = countRatings(profile.ratings)

  return (
    <dl className="grid grid-cols-3 divide-x rounded-2xl border px-1.5 py-3.5">
      <Stat
        value={profile.stats.booksCirculated}
        label={
          <>
            livros já
            <br />
            circularam
          </>
        }
      />
      <Stat
        value={
          average === null ? (
            '–'
          ) : (
            <>
              {formatRating(average)}
              <Star
                className="size-4.5 fill-brand-gold text-brand-gold"
                aria-label="estrelas"
              />
            </>
          )
        }
        label={pluralize(ratingCount, 'avaliação', 'avaliações')}
      />
      <Stat
        value={formatPercent(profile.stats.onTimeReturnRate)}
        label={
          <>
            devoluções
            <br />
            no prazo
          </>
        }
      />
    </dl>
  )
}

function Stat({ value, label }: { value: ReactNode; label: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col-reverse items-center gap-0.5 text-center">
      <dt className="text-xs leading-snug text-muted-foreground">{label}</dt>
      <dd className="flex items-center gap-1 text-xl font-semibold tracking-tight">
        {value}
      </dd>
    </div>
  )
}
