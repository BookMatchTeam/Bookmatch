import {
  Compass,
  Heart,
  Library,
  LogOut,
  MessageCircle,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import { useEffect } from 'react'
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  useLocation,
  useMatches,
  useNavigate,
} from 'react-router'

import { paths } from '@/app/router/paths'
import { findRouteHandle } from '@/app/router/route-handle'
import { PagePlaceholder } from '@/components/page-placeholder'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { UserAvatar } from '@/components/user-avatar'
import {
  AuthThemeProvider,
  AuthThemeToggle,
  useAuthTheme,
  useSession,
  useSignOutMutation,
  type SessionUser,
} from '@/features/auth'
import { cn } from '@/lib/utils'

interface NavigationItem {
  label: string
  to: string
  icon: LucideIcon
}

const navigationItems: NavigationItem[] = [
  { label: 'Descobrir', to: paths.discovery, icon: Compass },
  { label: 'Estante', to: paths.bookshelf, icon: Library },
  { label: 'Matches', to: paths.matches, icon: Heart },
  { label: 'Mensagens', to: paths.messages, icon: MessageCircle },
  { label: 'Perfil', to: paths.profile, icon: UserRound },
]

export function AuthenticatedLayout() {
  return (
    <AuthThemeProvider>
      <ThemedScreen />
    </AuthThemeProvider>
  )
}

/**
 * Usa o mesmo tema claro/escuro das telas de auth, com a preferência salva lá.
 * A classe `dark` vai no `<html>` para valer também nos modais e menus, que
 * abrem fora desta árvore; `auth-screen` dá ao botão de tema as cores dele.
 */
function ThemedScreen() {
  const { isDark } = useAuthTheme()

  useEffect(() => {
    const root = document.documentElement

    root.classList.toggle('dark', isDark)

    return () => root.classList.remove('dark')
  }, [isDark])

  return (
    <div
      className={cn(
        'auth-screen bg-background text-foreground',
        isDark ? 'auth-dark' : 'auth-light',
      )}
    >
      <SessionGate />
    </div>
  )
}

function SessionGate() {
  const location = useLocation()
  const session = useSession()

  // Uma falha ao revalidar em segundo plano mantém a sessão já conhecida.
  if (session.data) {
    return <AuthenticatedShell user={session.data} />
  }

  if (session.isPending) {
    return <ShellSkeleton />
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

function ShellSkeleton() {
  return (
    <div
      className="flex h-dvh flex-col"
      role="status"
      aria-label="Carregando sua sessão"
    >
      <div className="flex h-16 flex-none items-center justify-between pr-4 pl-5">
        <Skeleton className="h-11.5 w-14 rounded-xl" />
        <div className="flex gap-2">
          <Skeleton className="size-11 rounded-full" />
          <Skeleton className="size-11 rounded-full" />
        </div>
      </div>
      <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col gap-4 px-4 pb-6">
        <div className="flex gap-2">
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-28 rounded-full" />
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
        <Skeleton className="max-h-150 flex-1 rounded-3xl" />
      </div>
    </div>
  )
}

function AuthenticatedShell({ user }: { user: SessionUser }) {
  const signOutMutation = useSignOutMutation()
  const {
    headerActions: HeaderActions,
    fullHeight,
    immersive,
  } = findRouteHandle(useMatches())

  if (immersive) {
    return (
      <main className="flex h-dvh flex-col">
        <Outlet />
      </main>
    )
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex-none md:border-b">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 pr-4 pl-5">
          <Link
            className="flex-none rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            to={paths.discovery}
            aria-label="BookMatch, ir para Descobrir"
          >
            <img
              className="h-11.5 w-14"
              src="/brand/bookmatch-full-logo.svg"
              alt=""
            />
          </Link>

          <nav
            className="hidden items-center gap-1 md:flex"
            aria-label="Navegação principal"
          >
            {navigationItems.map((item) => (
              <NavLink
                className={({ isActive }) =>
                  cn(
                    'rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                    isActive && 'bg-secondary font-semibold text-foreground',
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

          <div className="flex items-center gap-2">
            {HeaderActions ? <HeaderActions /> : null}
            <AuthThemeToggle />
            <AccountMenu
              user={user}
              isSigningOut={signOutMutation.isPending}
              onSignOut={() => signOutMutation.mutate()}
            />
          </div>
        </div>

        {signOutMutation.isError ? (
          <p
            className="mx-auto w-full max-w-6xl px-5 pb-3 text-sm text-destructive"
            role="alert"
          >
            Não foi possível sair. {signOutMutation.error.message}
          </p>
        ) : null}
      </header>

      <main
        className={cn(
          'flex min-h-0 flex-1 flex-col overflow-y-auto',
          fullHeight ? 'md:pt-4' : 'items-center px-4 py-8 sm:px-6 sm:py-12',
        )}
      >
        <Outlet />
      </main>

      <BottomNavigation />
    </div>
  )
}

function AccountMenu({
  user,
  isSigningOut,
  onSignOut,
}: {
  user: SessionUser
  isSigningOut: boolean
  onSignOut: () => void
}) {
  const navigate = useNavigate()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex-none rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        aria-label="Abrir menu da conta"
        title={user.name}
      >
        <UserAvatar className="size-11" name={user.name} colorSeed={user.id} />
      </DropdownMenuTrigger>
      {/* Sempre abre para baixo: virar para cima jogava o menu para fora da
          tela. Se faltar altura, o próprio menu rola (max-h do conteúdo). */}
      <DropdownMenuContent
        className="w-60"
        align="end"
        collisionAvoidance={{ side: 'none' }}
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-0.5 py-1.5">
            <span className="truncate text-sm font-semibold text-foreground">
              {user.name}
            </span>
            <span className="truncate">{user.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate(paths.profile)}>
          <UserRound />
          Meu perfil
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          disabled={isSigningOut}
          onClick={onSignOut}
        >
          <LogOut />
          {isSigningOut ? 'Saindo…' : 'Sair'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function BottomNavigation() {
  return (
    <nav
      className="grid flex-none grid-cols-5 border-t bg-background px-1 pt-2 pb-2.5 md:hidden"
      aria-label="Navegação principal"
    >
      {navigationItems.map(({ label, to, icon: Icon }) => (
        <NavLink
          className={({ isActive }) =>
            cn(
              'group flex flex-col items-center justify-center gap-1 rounded-lg text-xs font-medium text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
              isActive && 'font-semibold text-foreground',
            )
          }
          end
          key={to}
          to={to}
        >
          {({ isActive }) => (
            <>
              <span
                className={cn(
                  'flex h-7.5 items-center justify-center rounded-full transition-colors',
                  isActive && 'w-13 bg-secondary',
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
              </span>
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
