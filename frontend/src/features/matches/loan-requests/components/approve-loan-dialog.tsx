import { Bell, Handshake, Hourglass } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { UserAvatar } from '@/components/user-avatar'
import { buildApiUrl } from '@/services/api'

import type { BookLoanRequest, LoanBook } from '../../api/loans.types'
import { LoanBookCover } from '../../components/loan-book-cover'
import { firstName } from '../../lib/request-format'

export function ApproveLoanDialog({
  book,
  request,
  others,
  pending,
  error,
  onClose,
  onConfirm,
}: {
  book: LoanBook
  request: BookLoanRequest | null
  others: number
  pending: boolean
  error?: string
  onClose: () => void
  onConfirm: () => void
}) {
  const name = request ? firstName(request.requester.name) : ''
  return (
    <Dialog
      open={request !== null}
      onOpenChange={(open) => {
        if (!open && !pending) onClose()
      }}
    >
      {request ? (
        <DialogContent
          className="top-auto bottom-0 left-0 max-h-9/10 max-w-full translate-x-0 translate-y-0 gap-5 overflow-y-auto rounded-t-3xl rounded-b-none p-5 pb-7 sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:p-6"
          showCloseButton={false}
        >
          <span
            className="mx-auto h-1 w-10 rounded-full bg-border sm:hidden"
            aria-hidden="true"
          />
          <DialogHeader>
            <div className="flex items-center gap-4">
              <span className="relative mr-3">
                <LoanBookCover url={book.coverUrl} className="h-18 w-12" />
                <UserAvatar
                  className="absolute -right-4 -bottom-1 size-9 ring-3 ring-background"
                  name={request.requester.name}
                  colorSeed={request.requester.id}
                  photoUrl={
                    request.requester.photoUrl
                      ? buildApiUrl(request.requester.photoUrl).toString()
                      : null
                  }
                />
              </span>
              <DialogTitle className="flex-1 text-xl leading-snug">
                Emprestar {book.title} para {name}?
              </DialogTitle>
            </div>
            <DialogDescription className="sr-only">
              Confirme o empréstimo para abrir a conversa e combinar a entrega.
            </DialogDescription>
          </DialogHeader>
          <ul className="flex flex-col gap-3 text-base leading-relaxed text-soft-foreground">
            <li className="flex gap-3">
              <Hourglass
                className="mt-1 size-5 flex-none text-brand-teal"
                aria-hidden="true"
              />
              <span>
                Prazo de {book.loanDays} dias a partir da entrega, como está no
                seu anúncio.
              </span>
            </li>
            <li className="flex gap-3">
              <Handshake
                className="mt-1 size-5 flex-none text-brand-teal"
                aria-hidden="true"
              />
              <span>
                Abre uma conversa com {name} para vocês combinarem onde e
                quando.
              </span>
            </li>
            {others > 0 ? (
              <li className="flex gap-3">
                <Bell
                  className="mt-1 size-5 flex-none text-brand-teal"
                  aria-hidden="true"
                />
                <span>
                  {others === 1
                    ? 'A outra pessoa recebe um aviso de que o livro já foi emprestado.'
                    : `As outras ${others} pessoas recebem um aviso de que o livro já foi emprestado.`}
                </span>
              </li>
            ) : null}
          </ul>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <Button
            className="h-12 w-full rounded-xl text-base"
            onClick={onConfirm}
            disabled={pending}
          >
            {pending ? 'Confirmando…' : 'Confirmar empréstimo'}
          </Button>
          <Button
            className="w-full text-brand-link"
            variant="ghost"
            onClick={onClose}
            disabled={pending}
          >
            Voltar para a lista
          </Button>
        </DialogContent>
      ) : null}
    </Dialog>
  )
}
