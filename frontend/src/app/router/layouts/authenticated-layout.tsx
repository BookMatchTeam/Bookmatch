import {
  Compass,
  Heart,
  Library,
  LogOut,
  MessageCircle,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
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
  CompleteSignUpDialog,
  SignUpDoneToast,
  useAuthTheme,
  useGoogleSignUp,
  useSession,
  useSignOutMutation,
  type CompletedSignUp,
} from '@/features/auth'
import { useChatRealtime } from '@/features/chat'
import { useLoanRequestCount, useTradeLikeCount } from '@/features/matches'
import { CompleteProfileDialog } from '@/features/profile'
import { cn } from '@/lib/utils'
import { buildApiUrl, isApiError } from '@/services/api'

interface NavigationItem {
  label: string
  to: string
  icon: LucideIcon
}

/** Quem aparece no cabeçalho: a conta logada ou o cadastro pelo Google. */
interface ShellUser {
  name: string
  email: string
  /** Define a cor do avatar de iniciais. */
  avatarSeed: string
  /** Endereço absoluto da foto de perfil, ou `null` sem foto. */
  photoUrl: string | null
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
  // Sem sessão, procura um cadastro pelo Google ainda não concluído.
  const googleSignUp = useGoogleSignUp({ enabled: session.data === null })
  const [welcome, setWelcome] = useState<CompletedSignUp | null>(null)
  const dismissWelcome = useCallback(() => setWelcome(null), [])

  // Uma falha ao revalidar em segundo plano mantém a sessão já conhecida.
  if (session.data) {
    return (
      <AuthenticatedShell
        user={{
          name: session.data.name,
          email: session.data.email,
          avatarSeed: session.data.id,
          photoUrl: session.data.photoUrl
            ? buildApiUrl(session.data.photoUrl).toString()
            : null,
        }}
        overlay={
          <>
            <CompleteProfileDialog key={session.data.id} user={session.data} />
            {welcome ? (
              <SignUpDoneToast user={welcome.user} onDismiss={dismissWelcome} />
            ) : null}
          </>
        }
      />
    )
  }

  if (session.isPending) {
    return <ShellSkeleton />
  }

  if (session.isError) {
    return (
      <ConnectionError
        description={session.error.message}
        retrying={session.isFetching}
        onRetry={() => session.refetch()}
      />
    )
  }

  // Cadastro pelo Google em andamento: a área logada abre com o pop-up
  // obrigatório por cima. Sem sessão, as telas não são montadas, porque as
  // chamadas delas à API responderiam 401.
  if (googleSignUp.data) {
    return (
      <AuthenticatedShell
        user={{
          name: googleSignUp.data.name,
          email: googleSignUp.data.email,
          avatarSeed: googleSignUp.data.email,
          photoUrl: null,
        }}
        content={<ContentSkeleton />}
        overlay={
          <CompleteSignUpDialog
            signUp={googleSignUp.data}
            onComplete={setWelcome}
          />
        }
      />
    )
  }

  if (googleSignUp.isPending) {
    return <ShellSkeleton />
  }

  if (
    !isApiError(googleSignUp.error) ||
    googleSignUp.error.code !== 'GOOGLE_SIGN_UP_EXPIRED'
  ) {
    return (
      <ConnectionError
        description={googleSignUp.error.message}
        retrying={googleSignUp.isFetching}
        onRetry={() => googleSignUp.refetch()}
      />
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

function ConnectionError({
  description,
  retrying,
  onRetry,
}: {
  description: string
  retrying: boolean
  onRetry: () => void
}) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/30 px-4 py-12">
      <PagePlaceholder
        eyebrow="Sem conexão"
        title="Não foi possível verificar sua sessão"
        description={description}
      >
        <Button onClick={onRetry} disabled={retrying}>
          {retrying ? 'Tentando…' : 'Tentar novamente'}
        </Button>
      </PagePlaceholder>
    </main>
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
      <ContentSkeleton />
    </div>
  )
}

/** Esqueleto da tela Descobrir, enquanto o conteúdo não pode ser montado. */
function ContentSkeleton() {
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col gap-4 px-4 pb-6">
      <div className="flex gap-2">
        <Skeleton className="h-9 w-24 rounded-full" />
        <Skeleton className="h-9 w-28 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" />
      </div>
      <Skeleton className="max-h-150 flex-1 rounded-3xl" />
    </div>
  )
}

function AuthenticatedShell({
  user,
  content,
  overlay,
}: {
  user: ShellUser
  /** Substitui a tela da rota; sem ele, a rota é montada no `<Outlet />`. */
  content?: ReactNode
  /** Pop-up ou aviso exibido por cima da área logada. */
  overlay?: ReactNode
}) {
  const signOutMutation = useSignOutMutation()
  // Pedidos de empréstimo novos e curtidas de troca reais (match-troca RN-18).
  const newLoanCount = useLoanRequestCount() + useTradeLikeCount()
  const session = useSession()
  // Conversas e mensagens em tempo real em todo o app logado (ADR-014).
  useChatRealtime(Boolean(session.data))
  const {
    headerActions: HeaderActions,
    fullHeight,
    immersive,
  } = findRouteHandle(useMatches())

  if (immersive && !content) {
    return (
      <main className="flex h-dvh flex-col">
        <Outlet />
        {overlay}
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
                    'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                    isActive && 'bg-secondary font-semibold text-foreground',
                  )
                }
                key={item.to}
                to={item.to}
              >
                {item.label}
                {item.to === paths.matches ? (
                  <MatchesBadge count={newLoanCount} />
                ) : null}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {HeaderActions && !content ? <HeaderActions /> : null}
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
          fullHeight || content
            ? 'md:pt-4'
            : 'items-center px-4 py-8 sm:px-6 sm:py-12',
        )}
      >
        {content ?? <Outlet />}
      </main>

      <BottomNavigation newLoanCount={newLoanCount} />
      {overlay}
    </div>
  )
}

function AccountMenu({
  user,
  isSigningOut,
  onSignOut,
}: {
  user: ShellUser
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
        <UserAvatar
          className="size-11"
          name={user.name}
          colorSeed={user.avatarSeed}
          photoUrl={user.photoUrl}
        />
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

function BottomNavigation({ newLoanCount }: { newLoanCount: number }) {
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
          key={to}
          to={to}
        >
          {({ isActive }) => (
            <>
              <span
                className={cn(
                  'relative flex h-7.5 items-center justify-center rounded-full transition-colors',
                  isActive && 'w-13 bg-secondary',
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                {to === paths.matches ? (
                  <MatchesBadge count={newLoanCount} floating />
                ) : null}
              </span>
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

function MatchesBadge({
  count,
  floating = false,
}: {
  count: number
  floating?: boolean
}) {
  if (count <= 0) return null
  return (
    <span
      className={cn(
        'inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-like px-1 text-xs font-semibold text-like-foreground',
        floating && 'absolute -top-1 -right-2',
      )}
      aria-label={`${count} ${count === 1 ? 'novidade' : 'novidades'} em Matches`}
    >
      {count}
    </span>
  )
}
