import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'

import { paths } from '@/app/router/paths'
import { FormField, useZodForm } from '@/components/form'
import { useSession } from '@/features/auth/api/session.queries'
import { AuthButton } from '@/features/auth/components/auth-button'
import { AuthCardShell } from '@/features/auth/components/auth-card-shell'
import { authInputVariants } from '@/features/auth/components/auth-input-variants'
import { AuthTextLink } from '@/features/auth/components/auth-text-link'
import { GoogleSignInButton } from '@/features/auth/components/google-sign-in-button'
import { isApiError } from '@/services/api'

import { useSignInMutation } from './sign-in.queries'
import { signInSchema, type SignInFormData } from './sign-in.schema'

type SignInLocationState = {
  notice?: string
  /** Página protegida que a pessoa tentou abrir sem sessão. */
  from?: string
} | null

const fieldLabelClassName =
  'mb-[5px] block text-xs leading-[18px] font-medium text-auth-label'
const fieldErrorClassName = 'text-[11px] leading-5 text-auth-danger'
const fieldClassName = authInputVariants({ size: 'lg' })

function getRedirectPath(from: unknown) {
  // Só caminhos internos, para não virar um redirecionamento aberto.
  if (typeof from === 'string' && from.startsWith('/') && !from.startsWith('//')) {
    return from
  }

  return paths.discovery
}

export function SignInPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const locationState = location.state as SignInLocationState
  const notice = locationState?.notice
  const redirectPath = getRedirectPath(locationState?.from)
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

  if (session.data) {
    return <Navigate to={redirectPath} replace />
  }

  const submitting = form.formState.isSubmitting || signInMutation.isPending
  const rootError = form.formState.errors.root?.message

  return (
    <>
      <title>Entrar · BookMatch</title>
      <AuthCardShell>
        <p className="m-0 whitespace-nowrap text-[14.5px] text-auth-ink tracking-[-0.25px] max-[350px]:text-[13px]">
          Olá, seja bem vindo ao{' '}
          <strong className="font-extrabold text-auth-brand-gold italic">
            Book<span className="text-auth-brand-match">Match</span>
          </strong>
        </p>

        <h1 className="mt-[22px] mb-0 text-[36px] leading-[1.23] font-semibold tracking-[-1.05px]">
          Vamos
          <br />
          Começar?
        </h1>

        {notice ? (
          <p
            className="mt-5 mb-0 rounded-lg bg-auth-success-surface p-3 text-xs leading-5 text-auth-success-ink"
            role="status"
          >
            {notice}
          </p>
        ) : null}

        <form
          className={notice ? 'mt-5' : 'mt-[27px]'}
          onSubmit={handleSubmit}
          noValidate
        >
          <FormField
            control={form.control}
            name="email"
            id="signin-email"
            label="Entre com seu E-mail"
            type="email"
            placeholder="seuemail@exemplo.com"
            autoComplete="username"
            maxLength={254}
            disabled={submitting}
            labelClassName={fieldLabelClassName}
            fieldClassName={fieldClassName}
            errorClassName={fieldErrorClassName}
          />

          <FormField
            control={form.control}
            name="password"
            className="mt-[23px]"
            id="signin-password"
            label="Insira sua senha"
            type={showPassword ? 'text' : 'password'}
            placeholder="Senha"
            autoComplete="current-password"
            disabled={submitting}
            labelClassName={fieldLabelClassName}
            fieldClassName={`${fieldClassName} pr-12`}
            errorClassName={fieldErrorClassName}
            endAdornment={
              <button
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-auth-muted transition hover:text-auth-accent focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-auth-focus"
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                aria-pressed={showPassword}
                disabled={submitting}
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" className="size-[18px]" />
                ) : (
                  <Eye aria-hidden="true" className="size-[18px]" />
                )}
              </button>
            }
          />

          <div className="mt-[7px] flex justify-end">
            <AuthTextLink to={paths.recoverPassword}>
              Esqueci minha senha
            </AuthTextLink>
          </div>

          {rootError ? (
            <p
              className="mt-4 mb-0 rounded-lg bg-auth-soft-surface p-3 text-xs leading-5 text-auth-danger"
              role="alert"
            >
              {rootError}
            </p>
          ) : null}

          <AuthButton
            className="mt-[21px]"
            type="submit"
            disabled={submitting}
          >
            {submitting ? 'Entrando…' : 'Entrar'}
          </AuthButton>

          <p className="mt-[15px] mb-0 whitespace-nowrap text-center text-[12.5px] text-auth-muted max-[350px]:text-[11px]">
            Não possui uma conta?{' '}
            <Link
              className="font-bold text-auth-link underline underline-offset-2"
              to={paths.signUp}
            >
              Faça seu cadastro
            </Link>
          </p>

          <p className="mt-[26px] mb-0 text-[13.5px] font-semibold text-auth-label">
            Ou continue com:
          </p>

          <GoogleSignInButton onClick={() => navigate(paths.discovery)} />
        </form>
      </AuthCardShell>
    </>
  )
}
