import { Button } from '@/components/ui/button'

export function LoansError({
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
      className="flex flex-col items-center gap-3 rounded-3xl border p-6 text-center"
      role="alert"
    >
      <p className="font-semibold">Não foi possível carregar os pedidos</p>
      <p className="text-sm text-muted-foreground">{message}</p>
      <Button onClick={onRetry} disabled={retrying}>
        {retrying ? 'Tentando…' : 'Tentar novamente'}
      </Button>
    </div>
  )
}
export function LoansEmpty({
  title,
  description,
}: {
  title: string
  description?: string
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
      <img
        className="mb-3 h-16 w-26"
        src="/illustrations/cat-lying-down.svg"
        alt=""
      />
      <p className="text-base font-semibold">{title}</p>
      {description ? (
        <p className="text-sm text-muted-foreground">{description}</p>
      ) : null}
    </div>
  )
}
