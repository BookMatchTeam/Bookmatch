import { ChevronLeft } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { generatePath, Link, useNavigate, useParams } from 'react-router'

import { paths } from '@/app/router/paths'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { UserAvatar } from '@/components/user-avatar'
import { buildApiUrl } from '@/services/api'

import {
  useApproveLoanRequest,
  useBookLoanRequests,
  useMarkLoanRequestsAsSeen,
} from '../api/loans.queries'
import type { BookLoanRequest, LoanRequester } from '../api/loans.types'
import { LoanBookCover } from '../components/loan-book-cover'
import { LoansEmpty, LoansError } from '../components/loans-feedback'
import { ApproveLoanDialog } from './components/approve-loan-dialog'
import { RequesterProfileDialog } from './components/requester-profile-dialog'
import { isNewMember, requestTime } from './loan-request-format'

export function LoanRequestsPage() {
  const { bookId = '' } = useParams()
  const navigate = useNavigate()
  const query = useBookLoanRequests(bookId)
  const seen = useMarkLoanRequestsAsSeen()
  const { mutate: markSeen } = seen
  const openedBook = useRef<string | null>(null)
  const approval = useApproveLoanRequest(bookId)
  const [selected, setSelected] = useState<BookLoanRequest | null>(null)
  const [profile, setProfile] = useState<LoanRequester | null>(null)
  // Só os pedidos da primeira lista carregada: um pedido que chega depois
  // continua novo até a próxima abertura (RN-18).
  const shownIds = useRef<string[]>([])
  useEffect(() => {
    if (query.data && openedBook.current !== bookId) {
      openedBook.current = bookId
      const ids = query.data.items.map((item) => item.id)
      shownIds.current = ids
      if (ids.length > 0) markSeen({ bookId, requestIds: ids })
    }
  }, [bookId, query.data, markSeen])
  const data = query.data
  function closeApproval() {
    setSelected(null)
    approval.reset()
  }
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pb-6">
      <div className="flex items-center gap-2">
        <Link
          className={buttonVariants({
            variant: 'ghost',
            size: 'icon',
            className: '-ml-2 rounded-full',
          })}
          to={`${paths.matches}?aba=pedidos`}
          aria-label="Voltar para Pedidos"
        >
          <ChevronLeft />
        </Link>
        <h1 className="text-xl font-semibold">Pedidos</h1>
      </div>
      {query.isPending ? (
        <div
          className="flex flex-col gap-4"
          role="status"
          aria-label="Carregando quem pediu"
        >
          <Skeleton className="h-24 rounded-3xl" />
          <Skeleton className="h-36 rounded-3xl" />
          <Skeleton className="h-36 rounded-3xl" />
        </div>
      ) : query.isError ? (
        <LoansError
          message={query.error.message}
          retrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      ) : data ? (
        <>
          <div className="flex items-center gap-3 rounded-3xl bg-brand-mint p-3.5">
            <LoanBookCover url={data.book.coverUrl} className="h-16 w-11" />
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="text-base font-semibold">{data.book.title}</h2>
              <p className="text-sm leading-relaxed text-soft-foreground">
                <span className="mr-1.5 inline-block size-2 rounded-full bg-listing-loan" />
                Empréstimo · {data.book.loanDays} dias, definido no anúncio
              </p>
            </div>
          </div>
          {seen.isError ? (
            <div
              className="flex flex-wrap items-center gap-2 text-sm text-destructive"
              role="alert"
            >
              <p>Não foi possível marcar os pedidos como vistos.</p>
              <Button
                variant="ghost"
                onClick={() => markSeen({ bookId, requestIds: shownIds.current })}
              >
                Tentar novamente
              </Button>
            </div>
          ) : null}
          {data.items.length ? (
            <>
              <p className="font-semibold">
                {data.items.length}{' '}
                {data.items.length === 1 ? 'pessoa pediu' : 'pessoas pediram'}
              </p>
              <ul className="flex flex-col gap-3" aria-label="Quem pediu">
                {data.items.map((request) => (
                  <li
                    className="flex flex-col gap-4 rounded-3xl border p-4"
                    key={request.id}
                  >
                    <div className="flex items-center gap-3">
                      <UserAvatar
                        className="size-12 text-base"
                        name={request.requester.name}
                        colorSeed={request.requester.id}
                        photoUrl={
                          request.requester.photoUrl
                            ? buildApiUrl(request.requester.photoUrl).toString()
                            : null
                        }
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base font-semibold">
                          {request.requester.name}
                        </h3>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          Ainda sem avaliações
                        </p>
                      </div>
                      {isNewMember(request.requester.memberSince) ? (
                        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-soft-foreground">
                          Nova
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm text-muted-foreground">
                        Pediu {requestTime(request.createdAt)}
                      </p>
                      <div className="ml-auto flex gap-2">
                        <Button
                          className="rounded-xl"
                          variant="outline"
                          onClick={() => setProfile(request.requester)}
                        >
                          Ver perfil
                        </Button>
                        <Button
                          className="rounded-xl"
                          onClick={() => {
                            approval.reset()
                            setSelected(request)
                          }}
                        >
                          Emprestar
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <LoansEmpty title="Nenhum pedido pendente" />
              <Link
                className={buttonVariants({
                  variant: 'outline',
                  className: 'self-center',
                })}
                to={`${paths.matches}?aba=pedidos`}
              >
                Voltar para Pedidos
              </Link>
            </>
          )}
          <ApproveLoanDialog
            book={data.book}
            request={selected}
            others={Math.max(0, data.items.length - 1)}
            pending={approval.isPending}
            error={approval.error?.message}
            onClose={closeApproval}
            onConfirm={() => {
              if (selected)
                approval.mutate(selected.id, {
                  onSuccess: (result) =>
                    navigate(
                      generatePath(paths.conversation, {
                        conversationId: result.conversationId,
                      }),
                    ),
                })
            }}
          />
        </>
      ) : null}
      <RequesterProfileDialog
        person={profile}
        onClose={() => setProfile(null)}
      />
    </div>
  )
}
