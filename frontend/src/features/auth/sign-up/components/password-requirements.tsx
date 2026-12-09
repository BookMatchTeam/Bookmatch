import { Check } from 'lucide-react'

import { cn } from '@/lib/utils'

import { passwordRequirements } from '../sign-up.schema'

/** Lista dos requisitos da senha, marcados conforme a pessoa digita. */
export function PasswordRequirements({
  id,
  password,
}: {
  id: string
  password: string
}) {
  return (
    <ul
      className="m-0 mt-1 grid list-none grid-cols-2 gap-x-3 gap-y-2 p-0"
      id={id}
      aria-label="Requisitos da senha"
    >
      {passwordRequirements.map(({ label, isMet }) => {
        const met = isMet(password)

        return (
          <li
            key={label}
            className={cn(
              'flex items-center gap-2 text-[13px] transition-colors',
              met ? 'text-auth-ink' : 'text-auth-muted',
            )}
          >
            <span
              className={cn(
                'flex size-3.5 flex-none items-center justify-center rounded-full border-[1.5px] transition-colors',
                met
                  ? 'border-auth-accent bg-auth-accent text-auth-card'
                  : 'border-auth-border',
              )}
              aria-hidden="true"
            >
              {met ? <Check className="size-2.5" strokeWidth={3.5} /> : null}
            </span>
            {label}
            <span className="sr-only">{met ? ': atendido' : ': pendente'}</span>
          </li>
        )
      })}
    </ul>
  )
}
