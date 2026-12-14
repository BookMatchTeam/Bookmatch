import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'

interface ScreenHeaderProps {
  title: string
  /** Para onde voltar quando a tela foi aberta direto pela URL. */
  fallbackTo: string
  /** Botão à direita do título, como o de ajustes. */
  action?: ReactNode
}

/** Cabeçalho das telas do perfil: voltar, título e uma ação opcional. */
export function ScreenHeader({ title, fallbackTo, action }: ScreenHeaderProps) {
  const navigate = useNavigate()
  const location = useLocation()

  // Volta no histórico para não empilhar telas (perfil, ajustes, perfil…).
  // Aberta direto pela URL, não há tela anterior do app para onde voltar.
  function goBack() {
    if (location.key === 'default') navigate(fallbackTo, { replace: true })
    else navigate(-1)
  }

  return (
    <div className="grid h-14 grid-cols-[2.75rem_1fr_2.75rem] items-center">
      <button
        className="flex size-11 items-center justify-center rounded-full hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        type="button"
        onClick={goBack}
        aria-label="Voltar"
      >
        <ChevronLeft className="size-6" strokeWidth={2.2} />
      </button>
      <h1 className="text-center text-lg font-semibold">{title}</h1>
      {action ?? <span />}
    </div>
  )
}
