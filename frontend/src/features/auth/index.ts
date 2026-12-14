export {
  clearSession,
  updateSessionUser,
  sessionQueryKey,
  useSession,
  useSignOutMutation,
} from './api/session.queries'
export type { SessionUser } from './api/session.types'
// Tema claro/escuro das telas de auth, reaproveitado pela área autenticada.
export { AuthThemeToggle } from './components/auth-theme-toggle'
export { AuthThemeProvider } from './hooks/auth-theme-provider'
export { useAuthTheme } from './hooks/use-auth-theme'
export { toggleThemeWithTransition } from './lib/toggle-theme-with-transition'
// Cadastro pelo Google, concluído num pop-up obrigatório da área logada.
export { CompleteSignUpDialog } from './complete-sign-up/complete-sign-up-dialog'
export { SignUpDoneToast } from './complete-sign-up/components/sign-up-done-toast'
export { useGoogleSignUp } from './complete-sign-up/complete-sign-up.queries'
export type { CompletedSignUp } from './complete-sign-up/complete-sign-up.queries'

export { useChangeName } from './api/change-name.queries'
export { useDeleteAccount } from './api/delete-account.queries'
export { accountFieldsSchema } from './schemas/account-fields.schema'
