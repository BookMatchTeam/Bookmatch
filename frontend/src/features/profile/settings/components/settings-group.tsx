import { ChevronRight, type LucideIcon } from 'lucide-react'
import { useId, type ReactNode } from 'react'

import { Skeleton } from '@/components/ui/skeleton'

interface SettingsGroupProps {
  title: string
  children: ReactNode
}

/** Grupo de ajustes com título, num cartão de linhas separadas. */
export function SettingsGroup({ title, children }: SettingsGroupProps) {
  const titleId = useId()

  return (
    <section className="flex flex-col gap-2.5" aria-labelledby={titleId}>
      <h2
        className="px-2 text-xs font-semibold tracking-widest text-muted-foreground uppercase"
        id={titleId}
      >
        {title}
      </h2>
      <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
        {children}
      </ul>
    </section>
  )
}

export function SettingsIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex size-9 flex-none items-center justify-center rounded-lg bg-muted text-secondary-foreground/85 dark:text-muted-foreground">
      <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
    </span>
  )
}

interface SettingsRowProps {
  icon: LucideIcon
  label: string
  /** Valor atual, à direita. `undefined` mostra um esqueleto. */
  value?: string | null
  onClick?: () => void
}

/** Linha de ajuste que abre a tela do item. */
export function SettingsRow({ icon, label, value, onClick }: SettingsRowProps) {
  return (
    <li>
      <button
        className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none"
        type="button"
        onClick={onClick}
      >
        <SettingsIcon icon={icon} />
        <span className="min-w-0 flex-1 text-base font-medium">{label}</span>
        {value === undefined ? (
          <Skeleton className="h-4 w-16" />
        ) : value ? (
          <span className="text-sm whitespace-nowrap text-muted-foreground">
            {value}
          </span>
        ) : null}
        <ChevronRight
          className="size-5 flex-none text-muted-foreground"
          aria-hidden="true"
        />
      </button>
    </li>
  )
}
