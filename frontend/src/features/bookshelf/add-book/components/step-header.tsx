import { ChevronLeft } from 'lucide-react'

import { cn } from '@/lib/utils'

interface StepHeaderProps {
  step: number
  total: number
  label: string
  onBack: () => void
}

/** Cabeçalho dos passos 2 e 3: voltar, título, passo atual e progresso. */
export function StepHeader({ step, total, label, onBack }: StepHeaderProps) {
  return (
    <div className="flex-none">
      <div className="grid h-14 grid-cols-[3.5rem_1fr_3.5rem] items-center px-2">
        <button
          className="flex size-11 items-center justify-center rounded-full hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          type="button"
          onClick={onBack}
          aria-label="Voltar"
        >
          <ChevronLeft className="size-5.5" strokeWidth={2.2} />
        </button>
        <div className="flex flex-col items-center">
          <h1 className="text-base font-semibold">Novo livro</h1>
          <p className="text-xs text-muted-foreground">
            Passo {step} de {total} · {label}
          </p>
        </div>
      </div>
      <div
        className="mx-5 grid grid-cols-3 gap-1.5"
        role="progressbar"
        aria-label="Progresso do cadastro"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={step}
      >
        {Array.from({ length: total }, (_, index) => (
          <span
            className={cn(
              'h-1 rounded-full',
              index < step ? 'bg-primary' : 'bg-border',
            )}
            key={index}
          />
        ))}
      </div>
    </div>
  )
}
