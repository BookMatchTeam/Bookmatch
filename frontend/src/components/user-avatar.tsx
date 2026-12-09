import { cn } from '@/lib/utils'

const backgroundClassNames = [
  'bg-avatar-1',
  'bg-avatar-2',
  'bg-avatar-3',
  'bg-avatar-4',
  'bg-avatar-5',
  'bg-avatar-6',
] as const

/**
 * Iniciais do nome e do sobrenome: "Vitor Mendes" vira "VM" e
 * "Maria da Silva" vira "MS". Um nome só usa as duas primeiras letras.
 */
function getInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)

  if (words.length === 0) return '?'

  const first = Array.from(words[0])
  const initials =
    words.length === 1
      ? first.slice(0, 2).join('')
      : first[0] + Array.from(words[words.length - 1])[0]

  return initials.toLocaleUpperCase('pt-BR')
}

/** A mesma semente sempre escolhe a mesma cor. */
function pickBackground(seed: string) {
  let hash = 0

  for (const char of seed) {
    hash = (hash * 31 + char.codePointAt(0)!) >>> 0
  }

  return backgroundClassNames[hash % backgroundClassNames.length]
}

interface UserAvatarProps {
  name: string
  /** Define a cor de fundo. Use um valor estável, como o id do usuário. */
  colorSeed: string
  className?: string
}

/** Avatar com as iniciais do usuário sobre um fundo colorido. */
export function UserAvatar({ name, colorSeed, className }: UserAvatarProps) {
  return (
    <span
      className={cn(
        'inline-flex size-9 flex-none items-center justify-center rounded-full text-sm font-semibold text-avatar-foreground select-none',
        pickBackground(colorSeed),
        className,
      )}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  )
}
