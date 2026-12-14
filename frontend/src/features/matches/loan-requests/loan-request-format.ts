const DAY_MS = 86_400_000

export function requestTime(iso: string, now = Date.now()) {
  const elapsed = Math.max(0, now - new Date(iso).getTime())
  if (elapsed < 60_000) return 'agora'
  if (elapsed < 3_600_000) return `há ${Math.floor(elapsed / 60_000)} min`
  if (elapsed < DAY_MS) return `há ${Math.floor(elapsed / 3_600_000)} h`
  const days = Math.floor(elapsed / DAY_MS)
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
