import type {
  CirculationStats,
  HistoryEntry,
} from '../../api/bookshelf.types'
import { pluralize } from '../../lib/pluralize'
import { formatMonth, formatShortDate } from '../bookshelf-format'

interface HistoryTabProps {
  history: HistoryEntry[]
  stats: CirculationStats
}

interface MonthGroup {
  key: string
  label: string
  entries: HistoryEntry[]
}

/** Agrupa por mês, do mais recente para o mais antigo. */
function groupByMonth(history: HistoryEntry[]): MonthGroup[] {
  const groups = new Map<string, MonthGroup>()
  const sorted = history.toSorted((a, b) => b.date.localeCompare(a.date))

  for (const entry of sorted) {
    const date = new Date(entry.date)
    const key = `${date.getFullYear()}-${date.getMonth()}`
    const group = groups.get(key) ?? { key, label: formatMonth(date), entries: [] }

    group.entries.push(entry)
    groups.set(key, group)
  }

  return [...groups.values()]
}

export function HistoryTab({ history, stats }: HistoryTabProps) {
  const total = stats.loan + stats.trade + stats.donation

  return (
    <div className="flex flex-col">
      <CirculationSummary stats={stats} total={total} />

      {history.length === 0 ? (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Quando um livro seu circular, ele aparece aqui.
        </p>
      ) : (
        groupByMonth(history).map((group) => (
          <section key={group.key}>
            <h2 className="mt-5 mb-2 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
              {group.label}
            </h2>
            <ul>
              {group.entries.map((entry) => (
                <li
                  className="flex items-center gap-3 border-b border-muted py-2.5"
                  key={entry.id}
                >
                  <img
                    className="h-14 w-11 flex-none rounded-md object-cover"
                    src={entry.photo}
                    alt=""
                    loading="lazy"
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="text-sm leading-snug font-semibold">
                      {entry.title}
                    </p>
                    <p className="text-sm text-muted-foreground">{entry.detail}</p>
                  </div>
                  <time
                    className="flex-none text-xs text-muted-foreground"
                    dateTime={entry.date}
                  >
                    {formatShortDate(entry.date)}
                  </time>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}

function CirculationSummary({
  stats,
  total,
}: {
  stats: CirculationStats
  total: number
}) {
  const items = [
    { value: stats.loan, label: stats.loan === 1 ? 'empréstimo' : 'empréstimos' },
    { value: stats.trade, label: stats.trade === 1 ? 'troca' : 'trocas' },
    { value: stats.donation, label: stats.donation === 1 ? 'doação' : 'doações' },
  ]

  return (
    <div className="overflow-hidden rounded-2xl bg-brand-mint px-4 pt-4">
      <p className="text-lg leading-snug font-semibold">
        {total === 0
          ? 'Seus livros ainda não circularam'
          : `Seus livros já circularam ${pluralize(total, 'vez', 'vezes')}`}
      </p>
      <div className="mt-3 flex items-end gap-2">
        <dl className="grid flex-1 grid-cols-3 gap-2 pb-3">
          {items.map((item) => (
            <div className="flex flex-col-reverse" key={item.label}>
              <dt className="text-xs text-secondary-foreground dark:text-muted-foreground">
                {item.label}
              </dt>
              <dd className="text-2xl font-bold">{item.value}</dd>
            </div>
          ))}
        </dl>
        <img
          className="relative z-1 -mb-3.5 h-13.5 w-22 flex-none"
          src="/illustrations/cat-lying-down.svg"
          alt=""
        />
      </div>
      <div className="-mx-4 h-1.5 bg-shelf-board" />
      <div className="h-2.5" />
    </div>
  )
}
