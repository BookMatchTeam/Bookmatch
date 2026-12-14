import type { OfferedBook, ShelfActivity } from '../api/bookshelf.types'
import { pluralize } from '../lib/pluralize'

const DAY_MS = 24 * 60 * 60 * 1000

const shortDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'short',
})

/** "20 dez", sem o "de" e o ponto da abreviação. */
export function formatShortDate(iso: string) {
  const parts = shortDateFormatter.formatToParts(new Date(iso))
  const day = parts.find((part) => part.type === 'day')?.value ?? ''
  const month = parts.find((part) => part.type === 'month')?.value ?? ''

  return `${day} ${month.replace('.', '')}`
}

const relativeFormatter = new Intl.RelativeTimeFormat('pt-BR', {
  numeric: 'auto',
})

/** "há 2 horas", "ontem", "há 3 dias". */
export function formatTimeAgo(iso: string, now = Date.now()) {
  const minutes = Math.round((new Date(iso).getTime() - now) / 60_000)

  if (Math.abs(minutes) < 60) return relativeFormatter.format(minutes, 'minute')

  const hours = Math.round(minutes / 60)

  if (Math.abs(hours) < 24) return relativeFormatter.format(hours, 'hour')

  return relativeFormatter.format(Math.round(hours / 24), 'day')
}

const weekdayFormatter = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' })

/** "sáb, 14h" ou "sáb, 14h30". */
export function formatWeekdayTime(iso: string) {
  const date = new Date(iso)
  const weekday = weekdayFormatter.format(date).replace('.', '')
  const minutes = date.getMinutes()
  const time = `${date.getHours()}h${minutes ? String(minutes).padStart(2, '0') : ''}`

  return `${weekday}, ${time}`
}

/** Dias que faltam até a data, sem passar de zero. */
export function daysUntil(iso: string, now = Date.now()) {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - now) / DAY_MS))
}

/** Quanto do prazo já passou, de 0 a 1. */
export function elapsedShare(startIso: string, endIso: string, now = Date.now()) {
  const start = new Date(startIso).getTime()
  const end = new Date(endIso).getTime()

  if (end <= start) return 1

  return Math.min(1, Math.max(0, (now - start) / (end - start)))
}

const monthFormatter = new Intl.DateTimeFormat('pt-BR', { month: 'long' })
const monthYearFormatter = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
})

/** Nome do mês, com o ano só quando não é o ano corrente. */
export function formatMonth(date: Date, now = new Date()) {
  return date.getFullYear() === now.getFullYear()
    ? monthFormatter.format(date)
    : monthYearFormatter.format(date)
}

export type OfferedSealTone = 'match' | 'busy' | 'paused'

/** Selo da foto e linha de situação do livro no card de Ofereço. */
export function describeOfferedBook(book: OfferedBook): {
  seal?: { label: string; tone: OfferedSealTone }
  status: string
  highlighted: boolean
} {
  const likes = pluralize(book.likes, 'curtida', 'curtidas')

  switch (book.status) {
    case 'matched':
      return {
        seal: {
          label: pluralize(book.matches, 'match', 'matches'),
          tone: 'match',
        },
        status: likes,
        highlighted: false,
      }
    case 'lent':
      return {
        seal: { label: 'Emprestado', tone: 'busy' },
        status: book.note ?? 'Emprestado',
        highlighted: true,
      }
    case 'arranged':
      return {
        seal: { label: 'Combinado', tone: 'busy' },
        status: book.note ?? 'Entrega combinada',
        highlighted: true,
      }
    case 'paused':
      return {
        seal: { label: 'Pausado', tone: 'paused' },
        status: 'Pausado por você',
        highlighted: false,
      }
    default:
      return {
        status: book.likes ? `Disponível · ${likes}` : 'Disponível',
        highlighted: false,
      }
  }
}

/** O que precisa de uma ação do usuário agora. */
export function needsAttention(activity: ShelfActivity) {
  return activity.kind === 'trade-match' || activity.kind === 'borrowed'
}
