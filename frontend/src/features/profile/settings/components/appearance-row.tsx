import { Moon, Sun, type LucideIcon } from 'lucide-react'
import { useId, type MouseEvent } from 'react'

import { toggleThemeWithTransition, useAuthTheme } from '@/features/auth'
import { cn } from '@/lib/utils'

import { SettingsIcon } from './settings-group'

/** Linha de aparência: troca o tema claro/escuro de todo o app. */
export function AppearanceRow() {
  const { isDark, toggleTheme } = useAuthTheme()
  const labelId = useId()

  function choose(dark: boolean, event: MouseEvent<HTMLButtonElement>) {
    if (dark !== isDark) toggleThemeWithTransition(event, toggleTheme)
  }

  return (
    <li className="flex min-h-14 items-center gap-3 px-4 py-2.5">
      <SettingsIcon icon={Sun} />
      <span className="min-w-0 flex-1 text-base font-medium" id={labelId}>
        Aparência
      </span>
      <div
        className="flex flex-none gap-1 rounded-xl bg-muted p-1"
        role="group"
        aria-labelledby={labelId}
      >
        <ThemeOption
          icon={Sun}
          label="Claro"
          selected={!isDark}
          onClick={(event) => choose(false, event)}
        />
        <ThemeOption
          icon={Moon}
          label="Escuro"
          selected={isDark}
          onClick={(event) => choose(true, event)}
        />
      </div>
    </li>
  )
}

function ThemeOption({
  icon: Icon,
  label,
  selected,
  onClick,
}: {
  icon: LucideIcon
  label: string
  selected: boolean
  onClick: (event: MouseEvent<HTMLButtonElement>) => void
}) {
  return (
    <button
      className={cn(
        'flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-secondary-foreground transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none dark:text-muted-foreground',
        selected
          ? 'bg-card font-semibold text-foreground shadow-sm dark:text-foreground'
          : 'hover:text-foreground',
      )}
      type="button"
      aria-pressed={selected}
      onClick={onClick}
    >
      <Icon className="size-4" aria-hidden="true" />
      {label}
    </button>
  )
}
