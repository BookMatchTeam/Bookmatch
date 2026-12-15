import { Navigate, createBrowserRouter } from 'react-router'

import { AuthenticatedLayout } from '@/app/router/layouts/authenticated-layout'
import { NotFoundPage } from '@/app/router/not-found-page'
import { paths } from '@/app/router/paths'
import type { AuthenticatedRouteHandle } from '@/app/router/route-handle'
import { AuthLayout } from '@/features/auth/layouts/auth-layout'

export const appRouter = createBrowserRouter([
  {
    index: true,
    element: <Navigate to={paths.signIn} replace />,
  },
  {
    Component: AuthLayout,
    children: [
      {
        path: paths.signIn,
        lazy: async () => {
          const { SignInPage } =
            await import('@/features/auth/sign-in/sign-in-page')

          return { Component: SignInPage }
        },
      },
      {
        path: paths.signUp,
        lazy: async () => {
          const { SignUpPage } =
            await import('@/features/auth/sign-up/sign-up-page')

          return { Component: SignUpPage }
        },
      },
      {
        path: paths.emailVerification,
        lazy: async () => {
          const { EmailVerificationPage } =
            await import('@/features/auth/email-verification/email-verification-page')

          return { Component: EmailVerificationPage }
        },
      },
      {
        path: paths.recoverPassword,
        lazy: async () => {
          const { RecoverPasswordPage } =
            await import('@/features/auth/recover-password/recover-password-page')

          return { Component: RecoverPasswordPage }
        },
      },
    ],
  },
  {
    Component: AuthenticatedLayout,
    children: [
      {
        path: paths.discovery,
        lazy: async () => {
          const { DiscoveryPage } =
            await import('@/features/discovery/discovery/discovery-page')
          const handle: AuthenticatedRouteHandle = { fullHeight: true }

          return { Component: DiscoveryPage, handle }
        },
      },
      {
        path: paths.bookshelf,
        lazy: async () => {
          const { BookshelfPage } =
            await import('@/features/bookshelf/bookshelf/bookshelf-page')
          const handle: AuthenticatedRouteHandle = { fullHeight: true }

          return { Component: BookshelfPage, handle }
        },
      },
      {
        path: paths.addBook,
        lazy: async () => {
          const { AddBookPage } =
            await import('@/features/bookshelf/add-book/add-book-page')
          const handle: AuthenticatedRouteHandle = { immersive: true }

          return { Component: AddBookPage, handle }
        },
      },
      {
        path: paths.matches,
        lazy: async () => {
          const { MatchesPage } =
            await import('@/features/matches/matches/matches-page')

          return { Component: MatchesPage }
        },
      },
      {
        path: paths.bookLoanRequests,
        lazy: async () => {
          const { LoanRequestsPage } =
            await import('@/features/matches/loan-requests/loan-requests-page')
          return { Component: LoanRequestsPage }
        },
      },
      {
        path: paths.tradeShelf,
        lazy: async () => {
          const { TradeShelfPage } =
            await import('@/features/matches/trade-shelf/trade-shelf-page')
          const handle: AuthenticatedRouteHandle = { fullHeight: true }

          return { Component: TradeShelfPage, handle }
        },
      },
      {
        path: paths.messages,
        lazy: async () => {
          const { MessagesPage } =
            await import('@/features/chat/messages/messages-page')
          const handle: AuthenticatedRouteHandle = { fullHeight: true }

          return { Component: MessagesPage, handle }
        },
      },
      {
        path: paths.conversation,
        lazy: async () => {
          const { ConversationPage } =
            await import('@/features/chat/conversation/conversation-page')
          const handle: AuthenticatedRouteHandle = { immersive: true }

          return { Component: ConversationPage, handle }
        },
      },
      {
        path: paths.profile,
        lazy: async () => {
          const { ProfilePage } =
            await import('@/features/profile/profile/profile-page')

          const handle: AuthenticatedRouteHandle = { fullHeight: true }

          return { Component: ProfilePage, handle }
        },
      },
      {
        path: paths.editAbout,
        lazy: async () => {
          const { EditAboutPage } =
            await import('@/features/profile/edit-about/edit-about-page')
          const handle: AuthenticatedRouteHandle = { fullHeight: true }

          return { Component: EditAboutPage, handle }
        },
      },
      {
        path: paths.editIdentity,
        lazy: async () => {
          const { EditIdentityPage } =
            await import('@/features/profile/edit-identity/edit-identity-page')
          const handle: AuthenticatedRouteHandle = { fullHeight: true }

          return { Component: EditIdentityPage, handle }
        },
      },
      {
        path: paths.settings,
        lazy: async () => {
          const { SettingsPage } =
            await import('@/features/profile/settings/settings-page')
          const handle: AuthenticatedRouteHandle = { fullHeight: true }

          return { Component: SettingsPage, handle }
        },
      },
    ],
  },
  {
    path: '*',
    Component: NotFoundPage,
  },
])
