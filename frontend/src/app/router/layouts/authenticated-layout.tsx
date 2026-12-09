import { LogOut } from 'lucide-react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router'

import { paths } from '@/app/router/paths'
import { PagePlaceholder } from '@/components/page-placeholder'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/user-avatar'
import {
  useSession,
  useSignOutMutation,
  type SessionUser,
} from '@/features/auth'
import { cn } from '@/lib/utils'

const navigationItems = [
  { label: 'Descobrir', to: paths.discovery },
  { label: 'Matches', to: paths.matches },
  { label: 'Mensagens', to: paths.messages },
  { label: 'Perfil', to: paths.profile },
]

export function AuthenticatedLayout() {
  const location = useLocation()
  const session = useSession()

  // Uma falha ao revalidar em segundo plano mantém a sessão já conhecida.
  if (session.data) {
    return <AuthenticatedShell user={session.data} />
  }

  if (session.isPending) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-background px-4">
        <p className="text-sm text-muted-foreground" role="status">
          Carregando…
        </p>
      </main>
    )
  }

  if (session.isError) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-muted/30 px-4 py-12">
        <PagePlaceholder
          eyebrow="Sem conexão"
          title="Não foi possível verificar sua sessão"
          description={session.error.message}
        >
          <Button
            onClick={() => session.refetch()}
            disabled={session.isFetching}
          >
            {session.isFetching ? 'Tentando…' : 'Tentar novamente'}
          </Button>
        </PagePlaceholder>
      </main>
    )
  }

  return (
    <Navigate
      to={paths.signIn}
      replace
      state={{
        from: `${location.pathname}${location.search}${location.hash}`,
      }}
    />
  )
}

function AuthenticatedShell({ user }: { user: SessionUser }) {
  const signOutMutation = useSignOutMutation()

  return (
    <div className="min-h-svh bg-background">
      <header className="border-b">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Link
            className="inline-flex items-center gap-2 font-heading font-semibold"
            to={paths.discovery}
          >
            <img
              src="/icons/bookmatch-sidebar.svg"
              width="32"
              height="32"
              alt=""
            />
            BookMatch
          </Link>

          <nav
            className="flex gap-1 overflow-x-auto pb-1 sm:pb-0"
            aria-label="Navegação principal"
          >
            {navigationItems.map((item) => (
              <NavLink
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                    isActive && 'bg-muted text-foreground',
                  )
                }
                end
                key={item.to}
                to={item.to}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span
              className="flex min-w-0 items-center gap-2"
              title={user.email}
            >
              <UserAvatar name={user.name} colorSeed={user.id} />
              <span className="truncate text-sm text-muted-foreground">
                {user.name}
              </span>
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => signOutMutation.mutate()}
              disabled={signOutMutation.isPending}
            >
              <LogOut aria-hidden="true" />
              {signOutMutation.isPending ? 'Saindo…' : 'Sair'}
            </Button>
          </div>
        </div>

        {signOutMutation.isError ? (
          <p
            className="mx-auto w-full max-w-6xl px-4 pb-3 text-sm text-destructive sm:px-6"
            role="alert"
          >
            Não foi possível sair. {signOutMutation.error.message}
          </p>
        ) : null}
      </header>

      <main className="mx-auto flex w-full max-w-6xl justify-center px-4 py-8 sm:px-6 sm:py-12">
        <Outlet />
      </main>
    </div>
  )
}
