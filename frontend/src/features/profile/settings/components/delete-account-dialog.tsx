import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { useDeleteAccount } from '@/features/auth'

interface DeleteAccountDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Confirmação da exclusão da conta (excluir-conta RN-09 e RN-10). Com
 * sucesso, a sessão é descartada e o layout leva a pessoa ao login.
 */
export function DeleteAccountDialog({
  open,
  onOpenChange,
}: DeleteAccountDialogProps) {
  const deletion = useDeleteAccount()
  const pending = deletion.isPending

  return (
    <Dialog
      open={open}
      disablePointerDismissal={pending}
      onOpenChange={(next, eventDetails) => {
        if (pending) {
          eventDetails.cancel()

          return
        }
        if (!next) deletion.reset()
        onOpenChange(next)
      }}
    >
      <DialogContent closeButtonDisabled={pending}>
        <DialogTitle>Excluir sua conta?</DialogTitle>
        <DialogDescription>
          Seus livros, fotos, gêneros e o seu “Sobre mim” serão apagados para
          sempre. Não dá para desfazer.
        </DialogDescription>
        {deletion.isError ? (
          <p role="alert" className="text-sm text-destructive">
            Não foi possível excluir a conta. {deletion.error.message}
          </p>
        ) : null}
        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            type="button"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            variant="destructive"
            type="button"
            disabled={pending}
            onClick={() => deletion.mutate()}
          >
            {pending ? 'Excluindo…' : 'Excluir conta'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
