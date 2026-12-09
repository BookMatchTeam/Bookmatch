import { useId } from 'react'

import { useAuthTheme } from '@/features/auth/hooks/use-auth-theme'
import { toggleThemeWithTransition } from '@/features/auth/lib/toggle-theme-with-transition'
import { cn } from '@/lib/utils'

const toggleVariants = {
  floating:
    'absolute top-[13px] right-[13px] z-30 size-[34px] border-auth-border bg-auth-surface shadow-[var(--auth-toggle-shadow)] [&_svg]:size-[17px]',
  inline: 'size-11 border-auth-divider bg-auth-card [&_svg]:size-[22px]',
} as const

const rayAngles = [0, 45, 90, 135, 180, 225, 270, 315]

export function AuthThemeToggle({
  variant = 'floating',
}: {
  variant?: keyof typeof toggleVariants
}) {
  const { isDark, toggleTheme } = useAuthTheme()
  // O id do React tem caracteres que quebram dentro de url(#...).
  const maskId = `theme-mask-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const label = `Ativar modo ${isDark ? 'claro' : 'escuro'}`

  return (
    <button
      className={cn(
        'grid shrink-0 place-items-center rounded-full border border-solid p-0 text-auth-ink transition-colors hover:bg-auth-soft-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-focus',
        toggleVariants[variant],
      )}
      type="button"
      onClick={(event) => toggleThemeWithTransition(event, toggleTheme)}
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="overflow-visible">
        <defs>
          <mask id={maskId}>
            <rect width="24" height="24" fill="#fff" />
            <circle
              className="theme-icon-bite"
              cx="17"
              cy="7"
              r="6.5"
              fill="#000"
            />
          </mask>
        </defs>
        <circle
          className="theme-icon-core"
          cx="12"
          cy="12"
          r="8.5"
          fill="currentColor"
          mask={`url(#${maskId})`}
        />
        <g
          className="theme-icon-rays"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          {rayAngles.map((angle) => (
            <path
              key={angle}
              d="M12 1.5v2.6"
              transform={`rotate(${angle} 12 12)`}
            />
          ))}
        </g>
      </svg>
    </button>
  )
}
