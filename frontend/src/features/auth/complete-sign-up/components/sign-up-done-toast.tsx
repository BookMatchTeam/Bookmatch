import { Check } from 'lucide-react'
import { useEffect } from 'react'

import type { SessionUser } from '@/features/auth/api/session.types'

/** Tempo que o aviso fica na tela antes de sumir sozinho. */
const VISIBLE_MS = 5000

function getFirstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name
}

/** Aviso de que o cadastro pelo Google terminou, com a cidade escolhida. */
export function SignUpDoneToast({
  user,
  photoFailed = false,
  onDismiss,
}: {
  user: SessionUser
  /** A foto escolhida não foi salva (foto-perfil RN-22). */
  photoFailed?: boolean
  onDismiss: () => void
}) {
  useEffect(() => {
    const timeout = setTimeout(onDismiss, VISIBLE_MS)

    return () => clearTimeout(timeout)
  }, [onDismiss])

  return (
    <div
      className="fixed inset-x-4 bottom-24 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-primary px-4 py-3.5 text-primary-foreground shadow-xl duration-200 animate-in fade-in-0 slide-in-from-bottom-4 md:bottom-6"
      role="status"
    >
      <span className="flex size-8 flex-none items-center justify-center rounded-full bg-brand-sky text-primary">
        <Check className="size-4.5" strokeWidth={2.6} aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[15px] font-semibold">
          Tudo pronto, {getFirstName(user.name)}!
        </span>
        <span className="text-[13px] text-primary-foreground/80">
          Mostrando livros perto de {user.city.name}, {user.city.uf}.
        </span>
        {photoFailed ? (
          <span className="text-[13px] text-primary-foreground/80">
            Não foi possível salvar sua foto.
          </span>
        ) : null}
      </span>
    </div>
  )
}
