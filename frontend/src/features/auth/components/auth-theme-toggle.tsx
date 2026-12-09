import { Moon, Sun } from 'lucide-react'

import { useAuthTheme } from '@/features/auth/hooks/use-auth-theme'
import { cn } from '@/lib/utils'

export function AuthThemeToggle({ className }: { className?: string }) {
  const { isDark, toggleTheme } = useAuthTheme()

  return (
    <button
      className={cn(
        'grid place-items-center rounded-full border border-auth-border bg-auth-surface p-0 text-auth-ink transition hover:bg-auth-soft-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-focus',
        className,
      )}
      type="button"
      onClick={toggleTheme}
      aria-label={`Ativar modo ${isDark ? 'claro' : 'escuro'}`}
      title={`Ativar modo ${isDark ? 'claro' : 'escuro'}`}
    >
      {isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </button>
  )
}
