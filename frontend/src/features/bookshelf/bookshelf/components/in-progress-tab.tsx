import { ArrowRightLeft } from 'lucide-react'
import type { PropsWithChildren } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import type {
  BorrowedActivity,
  DonationPickupActivity,
  LentActivity,
  ShelfActivity,
  TradeMatchActivity,
} from '../../api/bookshelf.types'
import { getFirstName } from '../../lib/person'
import { pluralize } from '../../lib/pluralize'
import { shareTypeDotClassNames } from '../../lib/share-type'
import {
  daysUntil,
  elapsedShare,
  formatShortDate,
  formatTimeAgo,
  formatWeekdayTime,
  needsAttention,
} from '../bookshelf-format'

interface InProgressTabProps {
  activities: ShelfActivity[]
  onOpenChat: () => void
}

export function InProgressTab({ activities, onOpenChat }: InProgressTabProps) {
  const pending = activities.filter(needsAttention)
  const away = activities.filter((activity) => !needsAttention(activity))

  if (activities.length === 0) {
    return (
      <p className="rounded-2xl border px-4 py-8 text-center text-sm text-muted-foreground">
        Nada circulando agora. Quando um livro der match ou for emprestado, ele
        aparece aqui.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {pending.length > 0 ? (
        <Section title="Precisa de você">
          {pending.map((activity) =>
            activity.kind === 'trade-match' ? (
              <TradeMatchCard
                activity={activity}
                onOpenChat={onOpenChat}
                key={activity.id}
              />
            ) : activity.kind === 'borrowed' ? (
              <BorrowedCard
                activity={activity}
                onOpenChat={onOpenChat}
                key={activity.id}
              />
            ) : null,
          )}
        </Section>
      ) : null}

      {away.length > 0 ? (
        <Section
          className={pending.length > 0 ? 'mt-2' : undefined}
          title="Seus livros fora de casa"
        >
          {away.map((activity) =>
            activity.kind === 'lent' ? (
              <LentCard activity={activity} key={activity.id} />
            ) : activity.kind === 'donation-pickup' ? (
              <DonationPickupCard activity={activity} key={activity.id} />
            ) : null,
          )}
        </Section>
      ) : null}
    </div>
  )
}

function Section({
  title,
  className,
  children,
}: PropsWithChildren<{ title: string; className?: string }>) {
  return (
    <section className={cn('flex flex-col gap-3', className)}>
      <h2 className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
        {title}
      </h2>
      {children}
    </section>
  )
}

function Pill({
  dotClassName,
  className,
  children,
}: PropsWithChildren<{ dotClassName: string; className?: string }>) {
  return (
    <span
      className={cn(
        'flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold',
        className,
      )}
    >
      <span className={cn('size-1.75 rounded-full', dotClassName)} />
      {children}
    </span>
  )
}

function Thumb({ src, alt }: { src: string; alt: string }) {
  return (
    <img
      className="h-16.5 w-13 flex-none rounded-lg object-cover"
      src={src}
      alt={alt}
      loading="lazy"
    />
  )
}

function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div
      className="h-1.5 overflow-hidden rounded-full bg-muted"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
    >
      <div
        className="h-full rounded-full bg-brand-teal"
        style={{ width: `${value * 100}%` }}
      />
    </div>
  )
}

function TradeMatchCard({
  activity,
  onOpenChat,
}: {
  activity: TradeMatchActivity
  onOpenChat: () => void
}) {
  const partnerFirstName = getFirstName(activity.partner.name)

  return (
    <article className="flex flex-col gap-3 rounded-2xl border-2 border-listing-trade bg-listing-trade/8 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <Pill
          className="bg-card text-card-foreground"
          dotClassName={shareTypeDotClassNames.trade}
        >
          Match · troca
        </Pill>
        <span className="text-xs text-muted-foreground">
          {formatTimeAgo(activity.matchedAt)}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex flex-none items-center gap-1.5">
          <Thumb src={activity.myBook.photo} alt={`Seu ${activity.myBook.title}`} />
          <ArrowRightLeft
            className="size-4.5 text-muted-foreground"
            aria-hidden="true"
          />
          <Thumb
            src={activity.theirBook.photo}
            alt={`${activity.theirBook.title}, de ${partnerFirstName}`}
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="text-base font-semibold">
            Troca com {activity.partner.name}
          </h3>
          <p className="text-sm text-secondary-foreground dark:text-muted-foreground">
            Seu {activity.myBook.title} pelo {activity.theirBook.title} de{' '}
            {partnerFirstName}
          </p>
        </div>
      </div>
      <Button
        className="h-11 rounded-xl text-sm font-semibold"
        onClick={onOpenChat}
      >
        Combinar a entrega no chat
      </Button>
    </article>
  )
}

function BorrowedCard({
  activity,
  onOpenChat,
}: {
  activity: BorrowedActivity
  onOpenChat: () => void
}) {
  const ownerFirstName = getFirstName(activity.owner.name)
  const daysLeft = daysUntil(activity.dueAt)

  return (
    <article className="flex flex-col gap-3 rounded-2xl border bg-card p-3.5">
      <div className="flex items-center justify-between gap-2">
        <Pill
          className="bg-muted text-foreground"
          dotClassName={shareTypeDotClassNames.loan}
        >
          Está com você
        </Pill>
        <span className="text-xs font-semibold text-attention">
          Devolver até {formatShortDate(activity.dueAt)}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <Thumb
          src={activity.book.photo}
          alt={`${activity.book.title}, de ${ownerFirstName}`}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h3 className="text-base font-semibold">
            {activity.book.title}, de {ownerFirstName}
          </h3>
          <ProgressBar
            value={elapsedShare(activity.startedAt, activity.dueAt)}
            label="Tempo de empréstimo já usado"
          />
          <p className="text-sm text-muted-foreground">
            {daysLeft === 0
              ? 'O prazo de devolução termina hoje'
              : `${daysLeft === 1 ? 'Falta' : 'Faltam'} ${pluralize(daysLeft, 'dia', 'dias')} de empréstimo`}
          </p>
        </div>
      </div>
      <Button
        className="h-11 rounded-xl text-sm font-semibold"
        variant="outline"
        onClick={onOpenChat}
      >
        Combinar devolução
      </Button>
    </article>
  )
}

function LentCard({ activity }: { activity: LentActivity }) {
  const daysLeft = daysUntil(activity.dueAt)
  const returnLabel =
    daysLeft === 0 ? 'Volta hoje' : `Volta em ${pluralize(daysLeft, 'dia', 'dias')}`

  return (
    <article className="flex items-center gap-3 rounded-2xl border bg-card p-3.5">
      <Thumb src={activity.book.photo} alt={activity.book.title} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h3 className="text-base font-semibold">{activity.book.title}</h3>
        <p className="text-sm text-secondary-foreground dark:text-muted-foreground">
          Emprestado para {activity.borrower.name}
        </p>
        <ProgressBar
          value={elapsedShare(activity.startedAt, activity.dueAt)}
          label="Tempo de empréstimo já usado"
        />
        <p className="text-sm text-muted-foreground">
          {returnLabel} · {formatShortDate(activity.dueAt)}
        </p>
      </div>
    </article>
  )
}

function DonationPickupCard({ activity }: { activity: DonationPickupActivity }) {
  return (
    <article className="flex items-center gap-3 rounded-2xl border bg-card p-3.5">
      <Thumb src={activity.book.photo} alt={activity.book.title} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className="text-base font-semibold">{activity.book.title}</h3>
        <p className="text-sm text-secondary-foreground dark:text-muted-foreground">
          Doação para {activity.recipient.name}
        </p>
        <p className="text-sm text-muted-foreground">
          Retirada {formatWeekdayTime(activity.pickupAt)} · {activity.place}
        </p>
      </div>
    </article>
  )
}
