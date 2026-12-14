import type { DealType } from '../api/conversations.types'

export const dealLabels: Record<DealType, string> = {
  trade: 'Troca',
  loan: 'Empréstimo',
  donation: 'Doação',
}

/** Subtítulo do cabeçalho da conversa. */
export const dealSubtitles: Record<DealType, string> = {
  trade: 'Troca de livro',
  loan: 'Empréstimo de livro',
  donation: 'Doação de livro',
}

const timeFormatter = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
})

const shortWeekdayFormatter = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'short',
})

const shortDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
})

const longDayFormatter = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/** Dias de calendário entre a data e hoje: 0 é hoje, 1 é ontem. */
function daysBeforeToday(date: Date, now = new Date()) {
  const dayInMs = 24 * 60 * 60 * 1000

  return Math.round(
    (startOfDay(now).getTime() - startOfDay(date).getTime()) / dayInMs,
  )
}

function capitalize(text: string) {
  return text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1)
}

/** Hora de uma mensagem: "18:02". */
export function formatMessageTime(isoDate: string) {
  return timeFormatter.format(new Date(isoDate))
}

/**
 * Hora da última mensagem na lista: "10:42" hoje, "Ontem", o dia da semana
 * ("Seg") na última semana e a data ("05/12") antes disso.
 */
export function formatConversationTime(isoDate: string) {
  const date = new Date(isoDate)
  const days = daysBeforeToday(date)

  if (days <= 0) return timeFormatter.format(date)
  if (days === 1) return 'Ontem'
  if (days < 7) {
    return capitalize(shortWeekdayFormatter.format(date).replace('.', ''))
  }

  return shortDateFormatter.format(date)
}

/** Separador de dia no chat: "Hoje", "Ontem" ou "Sexta, 12 de dezembro". */
export function formatDaySeparator(isoDate: string) {
  const date = new Date(isoDate)
  const days = daysBeforeToday(date)

  if (days <= 0) return 'Hoje'
  if (days === 1) return 'Ontem'

  return capitalize(longDayFormatter.format(date).replace('-feira', ''))
}

/** Chave do dia de uma data, para agrupar mensagens por dia. */
export function getDayKey(isoDate: string) {
  return startOfDay(new Date(isoDate)).toISOString()
}

