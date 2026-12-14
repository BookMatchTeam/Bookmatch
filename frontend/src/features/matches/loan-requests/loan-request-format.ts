const MINUTE_MS = 60_000
const HOUR_MS = 3_600_000
const DAY_MS = 86_400_000

/** Dias de calendário, no fuso do aparelho, entre duas datas. */
function calendarDaysBetween(from: Date, to: Date) {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate())
  // Arredonda para absorver os dias de 23 h ou 25 h do horário de verão.
  return Math.round((end.getTime() - start.getTime()) / DAY_MS)
}

/**
 * "Pediu <tempo>" da tela de quem pediu (RN-16): "agora" (menos de 1 min),
 * "há N min" (menos de 1 h), "há N h" (no mesmo dia de calendário), "ontem"
 * (no dia anterior) e "há N dias" (antes disso).
 */
export function requestTime(iso: string, now = Date.now()) {
  const sent = new Date(iso)
  const elapsed = Math.max(0, now - sent.getTime())
  if (elapsed < MINUTE_MS) return 'agora'
  if (elapsed < HOUR_MS) return `há ${Math.floor(elapsed / MINUTE_MS)} min`
  const days = calendarDaysBetween(sent, new Date(now))
  if (days <= 0) return `há ${Math.floor(elapsed / HOUR_MS)} h`
  return days === 1 ? 'ontem' : `há ${days} dias`
}
export function isNewMember(iso: string, now = Date.now()) {
  return now - new Date(iso).getTime() < 30 * DAY_MS
}
export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name
}
export function memberSince(iso: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(iso))
}
