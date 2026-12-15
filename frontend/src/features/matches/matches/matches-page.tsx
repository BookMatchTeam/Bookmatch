import { ChevronRight } from 'lucide-react'
import { generatePath, Link, useSearchParams } from 'react-router'

import { paths } from '@/app/router/paths'
import { buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { UserAvatar } from '@/components/user-avatar'
import { cn } from '@/lib/utils'
import { buildApiUrl } from '@/services/api'

import { useReceivedLoans, useSentLoans } from '../api/loans.queries'
import { useReceivedTrades } from '../api/trades.queries'
import { LoanBookCover } from '../components/loan-book-cover'
import { LoansEmpty, LoansError } from '../components/loans-feedback'
import { RealErrorAlert } from '../components/real-error-alert'
import { TradesTab } from './components/trades-tab'

const tabs = ['pedidos', 'trocas', 'enviados'] as const
type Tab = (typeof tabs)[number]

const tabLabels: Record<Tab, string> = {
  pedidos: 'Pedidos',
  trocas: 'Trocas',
  enviados: 'Enviados',
}

const tabDescriptions: Record<Tab, string> = {
  pedidos:
    'Quem curtiu seus livros de empréstimo. Abra um livro, veja quem pediu e escolha para quem ele vai.',
  trocas:
    'Gente que quer trocar com você. Abra a estante da pessoa e curta um livro dela: se curtir, dá match.',
  enviados:
    'Acompanhe os livros que você pediu e a resposta de quem vai emprestar.',
}

function TabBadge({ count }: { count: number }) {
  if (count <= 0) return null
  return (
    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-like px-1.5 text-xs text-like-foreground">
      {count}
    </span>
  )
}

export function MatchesPage() {
  const [params, setParams] = useSearchParams()
  const requested = params.get('aba')
  const tab: Tab =
    requested === 'enviados' || requested === 'trocas' ? requested : 'pedidos'
  const received = useReceivedLoans()
  const trades = useReceivedTrades()
  const sent = useSentLoans(tab === 'enviados')
  const query = tab === 'pedidos' ? received : sent
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pb-6">
      <h1 className="text-2xl font-semibold tracking-tight">Matches</h1>
      <div
        className="grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1"
        role="group"
        aria-label="Abas de Matches"
      >
        {tabs.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            className={cn(
              'flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-soft-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
              tab === value && 'bg-background text-foreground shadow-sm',
            )}
            onClick={() =>
              setParams((current) => {
                const next = new URLSearchParams(current)
                next.set('aba', value)
                return next
              })
            }
          >
            {tabLabels[value]}
            <TabBadge
              count={
                value === 'pedidos'
                  ? (received.data?.tabNewCount ?? 0)
                  : value === 'trocas'
                    ? (trades.data?.items.length ?? 0)
                    : 0
              }
            />
          </button>
        ))}
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {tabDescriptions[tab]}
      </p>
      {tab === 'trocas' ? (
        <TradesTab query={trades} />
      ) : query.isPending ? (
        <div
          className="flex flex-col gap-3"
          role="status"
          aria-label="Carregando pedidos"
        >
          <Skeleton className="h-28 rounded-3xl" />
          <Skeleton className="h-28 rounded-3xl" />
        </div>
      ) : query.isError ? (
        <LoansError
          message={query.error.message}
          retrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <>
          {query.data?.realError ? (
            <RealErrorAlert
              message={query.data.realError}
              retrying={query.isFetching}
              onRetry={() => void query.refetch()}
            />
          ) : null}
          {tab === 'pedidos' ? (
            received.data?.items.length ? (
              <ul className="flex flex-col gap-3" aria-label="Pedidos recebidos">
                {received.data.items.map((item) => (
                  <li key={item.book.id}>
                    <Link
                      className="flex items-center gap-3.5 rounded-3xl border p-3.5 transition-colors hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      to={generatePath(paths.bookLoanRequests, {
                        bookId: item.book.id,
                      })}
                    >
                      <LoanBookCover url={item.book.coverUrl} />
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="truncate text-base font-semibold">
                          {item.book.title}
                        </span>
                        <span className="text-sm text-soft-foreground">
                          <span className="mr-1.5 inline-block size-2 rounded-full bg-listing-loan" />
                          Empréstimo · {item.book.loanDays} dias
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="flex -space-x-2">
                            {item.latestRequesters.map((person) => (
                              <UserAvatar
                                key={person.id}
                                className="size-7 text-xs ring-2 ring-background"
                                name={person.name}
                                colorSeed={person.id}
                                photoUrl={
                                  person.photoUrl
                                    ? buildApiUrl(person.photoUrl).toString()
                                    : null
                                }
                              />
                            ))}
                          </span>
                          <span className="text-sm font-semibold">
                            {item.pendingCount}{' '}
                            {item.pendingCount === 1 ? 'pedido' : 'pedidos'}
                          </span>
                          {item.newCount > 0 ? (
                            <span className="text-xs font-semibold text-brand-teal">
                              {item.newCount}{' '}
                              {item.newCount === 1 ? 'novo' : 'novos'}
                            </span>
                          ) : null}
                        </span>
                      </span>
                      <ChevronRight
                        className="size-5 flex-none text-muted-foreground"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <LoansEmpty
                title="Nenhum pedido por enquanto"
                description="Quando alguém curtir um livro seu de empréstimo, o pedido aparece aqui."
              />
            )
          ) : sent.data?.items.length ? (
            <ul className="flex flex-col gap-3" aria-label="Pedidos enviados">
              {sent.data.items.map((item) => (
                <li
                  className="flex items-center gap-3.5 rounded-3xl border p-3.5"
                  key={item.id}
                >
                  <LoanBookCover url={item.book.coverUrl} />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <h2 className="truncate font-semibold">{item.book.title}</h2>
                    <p className="truncate text-sm text-muted-foreground">
                      {item.owner.name}
                    </p>
                    <p
                      className={cn(
                        'text-sm',
                        item.status === 'APPROVED'
                          ? 'font-semibold text-brand-teal'
                          : 'text-muted-foreground',
                      )}
                    >
                      {item.status === 'PENDING'
                        ? `Aguardando ${item.owner.name.trim().split(/\s+/)[0]}`
                        : item.status === 'APPROVED'
                          ? 'Aprovado'
                          : 'Emprestado para outra pessoa'}
                    </p>
                    {item.status === 'APPROVED' && item.conversationId ? (
                      <Link
                        className={buttonVariants({
                          variant: 'outline',
                          className: 'mt-1 self-start',
                        })}
                        to={generatePath(paths.conversation, {
                          conversationId: item.conversationId,
                        })}
                      >
                        Abrir conversa
                      </Link>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <LoansEmpty
              title="Você ainda não pediu nenhum livro"
              description="Curta um livro de empréstimo na home para pedir."
            />
          )}
        </>
      )}
    </div>
  )
}
