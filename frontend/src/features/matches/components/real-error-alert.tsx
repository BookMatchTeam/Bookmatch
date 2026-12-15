import { Button } from '@/components/ui/button'

/**
 * Aviso de que os dados reais falharam, mostrado acima dos exemplos, que
 * continuam na tela (RN-37, RN-38 e match-troca RN-24).
 */
export function RealErrorAlert({
  message,
  retrying,
  onRetry,
}: {
  message: string
  retrying: boolean
  onRetry: () => void
}) {
  return (
    <div
      className="flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm"
      role="alert"
    >
      <span>{message}</span>
      <Button size="sm" variant="outline" disabled={retrying} onClick={onRetry}>
        {retrying ? 'Tentando…' : 'Tentar novamente'}
      </Button>
    </div>
  )
}
