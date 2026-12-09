import { authInputVariants } from '@/features/auth/components/auth-input-variants'
import { cn } from '@/lib/utils'

// Classes dos FormField nas telas com AuthPageShell.
export const authFieldLabelClassName =
  'text-sm leading-normal font-medium text-auth-label'
export const authFieldErrorClassName = 'text-xs text-auth-danger'
export const authFieldClassName = authInputVariants({ size: 'comfortable' })

// Seletor de UF dos formulários de cadastro.
export const authStateFieldClassName = cn(
  authFieldClassName,
  'w-full pr-3.5 pl-4 data-[size=default]:h-[52px] data-placeholder:text-auth-muted [&_svg]:text-auth-muted',
)
export const authStateContentClassName =
  'max-h-56 touch-pan-y overscroll-contain border border-auth-divider bg-auth-card p-1.5 text-auth-ink shadow-[var(--auth-panel-shadow-strong)] ring-1 ring-auth-border/30 [-webkit-overflow-scrolling:touch] [scrollbar-color:var(--auth-border)_transparent] [scrollbar-width:thin]'
export const authStateItemClassName =
  'min-h-11 rounded-lg px-3 py-2 text-sm text-auth-ink focus:bg-auth-soft-hover focus:text-auth-ink data-selected:bg-auth-soft-surface data-selected:font-semibold data-selected:text-auth-accent [&_svg]:text-auth-accent'

// Links para os termos no aceite do cadastro.
export const authTermsLinkClassName =
  'rounded-sm text-auth-link underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-focus'
