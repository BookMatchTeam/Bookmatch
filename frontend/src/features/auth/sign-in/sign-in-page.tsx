import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'

import { paths } from '@/app/router/paths'
import { FormField, useZodForm } from '@/components/form'
import { useSession } from '@/features/auth/api/session.queries'
import { AuthButton } from '@/features/auth/components/auth-button'
import {
  authFieldClassName,
  authFieldErrorClassName,
  authFieldLabelClassName,
} from '@/features/auth/components/auth-form-styles'
import { AuthPageFooter } from '@/features/auth/components/auth-page-footer'
import { AuthPageShell } from '@/features/auth/components/auth-page-shell'
import { AuthTextLink } from '@/features/auth/components/auth-text-link'
import { GoogleSignInButton } from '@/features/auth/components/google-sign-in-button'
import { OrDivider } from '@/features/auth/components/or-divider'
import { PasswordVisibilityToggle } from '@/features/auth/components/password-visibility-toggle'
import { cn } from '@/lib/utils'
import { isApiError } from '@/services/api'

import { useSignInMutation } from './sign-in.queries'
import { signInSchema, type SignInFormData } from './sign-in.schema'

type SignInLocationState = {
  notice?: string
  /** Página protegida que a pessoa tentou abrir sem sessão. */
  from?: string
} | null

function getRedirectPath(from: unknown) {
  // Só caminhos internos, para não virar um redirecionamento aberto.
  if (typeof from === 'string' && from.startsWith('/') && !from.startsWith('//')) {
    return from
  }

  return paths.discovery
}

// Motivos de `/entrar?google=` enviados pelo retorno do Google na API.
const googleSignInMessages = new Map([
  ['cancelado', 'Você cancelou a entrada com o Google.'],
  ['email-nao-verificado', 'Seu e-mail ainda não foi confirmado no Google.'],
  [
    'conta-vinculada',
    'Este e-mail já está ligado a outra conta Google. Entre com a conta Google certa ou use sua senha.',
  ],
])
const googleSignInFallbackMessage =
  'Não foi possível entrar com o Google. Tente novamente.'

export function SignInPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const locationState = location.state as SignInLocationState
  const notice = locationState?.notice
  const redirectPath = getRedirectPath(locationState?.from)
  const googleReason = new URLSearchParams(location.search).get('google')
  const googleMessage =
    googleReason === null
      ? null
      : (googleSignInMessages.get(googleReason) ?? googleSignInFallbackMessage)
  const [showPassword, setShowPassword] = useState(false)
  const session = useSession()
  const signInMutation = useSignInMutation()
  const form = useZodForm(signInSchema, {
    defaultValues: { email: '', password: '' },
  })

  const handleSubmit = form.handleSubmit(async (data: SignInFormData) => {
    form.clearErrors()

    try {
      // Com sucesso, a sessão é gravada e o redirecionamento abaixo leva a
      // pessoa para a página de destino.
      await signInMutation.mutateAsync(data)
    } catch (error) {
      if (isApiError(error) && error.code === 'EMAIL_NOT_VERIFIED') {
        const search = new URLSearchParams({ email: data.email })

        navigate(`${paths.emailVerification}?${search.toString()}`, {
          state: {
            notice:
              'Seu e-mail ainda não foi confirmado. Digite o código que enviamos ou peça um novo.',
          },
        })
        return
      }

      form.setError('root', {
        message: isApiError(error)
          ? error.message
          : 'Não foi possível entrar. Tente novamente.',
      })
    }
  })

  if (session.data && googleReason === null) {
    return <Navigate to={redirectPath} replace />
  }

  const submitting = form.formState.isSubmitting || signInMutation.isPending
  const rootError = form.formState.errors.root?.message

  return (
    <>
      <title>Entrar · BookMatch</title>
      <AuthPageShell
        eyebrow="EMPRÉSTIMOS, DOAÇÕES E TROCAS"
        title="Cada livro, uma nova história."
        footer={
          <AuthPageFooter
            invite={{
              prompt: 'Ainda não tem conta?',
              linkLabel: 'Faça seu cadastro',
              to: paths.signUp,
              state: { from: redirectPath },
            }}
          />
        }
      >
        <form
          className="flex flex-1 flex-col gap-5 px-6 pt-[22px] pb-6"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="flex flex-col gap-1.5">
            <h1 className="m-0 text-[28px] leading-[1.15] font-semibold tracking-[-0.6px]">
              Bem-vindo de volta
            </h1>
            <p className="m-0 text-[15px] text-auth-muted">
              Entre para ver as trocas perto de você.
            </p>
          </div>

          {notice ? (
            <p
              className="m-0 rounded-xl bg-auth-success-surface p-3 text-sm leading-5 text-auth-success-ink"
              role="status"
            >
              {notice}
            </p>
          ) : null}
          {googleMessage ? (
            <p
              className="m-0 rounded-xl bg-auth-soft-surface p-3 text-sm text-auth-danger"
              role="alert"
            >
              {googleMessage}
            </p>
          ) : null}

          <FormField
            control={form.control}
            name="email"
            id="signin-email"
            label="E-mail"
            type="email"
            placeholder="voce@exemplo.com"
            autoComplete="username"
            maxLength={254}
            disabled={submitting}
            labelClassName={authFieldLabelClassName}
            fieldClassName={authFieldClassName}
            errorClassName={authFieldErrorClassName}
          />

          <div className="grid gap-2">
            <div className="flex items-baseline justify-between gap-4">
              <label
                className={authFieldLabelClassName}
                htmlFor="signin-password"
              >
                Senha
              </label>
              <AuthTextLink className="text-sm" to={paths.recoverPassword}>
                Esqueci minha senha
              </AuthTextLink>
            </div>
            <FormField
              control={form.control}
              name="password"
              id="signin-password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Sua senha"
              autoComplete="current-password"
              disabled={submitting}
              fieldClassName={cn(authFieldClassName, 'pr-[52px]')}
              errorClassName={authFieldErrorClassName}
              endAdornment={
                <PasswordVisibilityToggle
                  visible={showPassword}
                  onToggle={() => setShowPassword((visible) => !visible)}
                  disabled={submitting}
                />
              }
            />
          </div>

          {rootError ? (
            <p
              className="m-0 rounded-[10px] bg-auth-soft-surface px-3 py-2.5 text-[13px] leading-[1.45] text-auth-danger"
              role="alert"
            >
              {rootError}
            </p>
          ) : null}

          <AuthButton size="comfortable" type="submit" disabled={submitting}>
            {submitting ? 'Entrando…' : 'Entrar'}
          </AuthButton>

          <OrDivider />

          <GoogleSignInButton from={redirectPath} />
        </form>
      </AuthPageShell>
    </>
  )
}
