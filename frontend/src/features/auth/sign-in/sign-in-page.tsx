import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'

import { paths } from '@/app/router/paths'
import { FormField, useZodForm } from '@/components/form'
import { AuthButton } from '@/features/auth/components/auth-button'
import { authInputVariants } from '@/features/auth/components/auth-input-variants'
import { AuthTextLink } from '@/features/auth/components/auth-text-link'
import { cn } from '@/lib/utils'

import { GoogleSignInButton } from './components/google-sign-in-button'
import { SignInFooter } from './components/sign-in-footer'
import { SignInHeader } from './components/sign-in-header'
import { SignInHero } from './components/sign-in-hero'
import { signInSchema } from './sign-in.schema'

const fieldLabelClassName = 'text-sm leading-normal font-medium text-auth-label'
const fieldErrorClassName = 'text-xs text-auth-danger'
const fieldClassName = cn(
  authInputVariants({ size: 'lg' }),
  'h-[52px] px-4 placeholder:text-auth-muted',
)

export function SignInPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const notice = (location.state as { notice?: string } | null)?.notice
  const [showPassword, setShowPassword] = useState(false)
  const form = useZodForm(signInSchema, {
    defaultValues: { identity: '', password: '' },
  })

  // Login ainda sem integração com a API: segue para a descoberta.
  const handleSubmit = form.handleSubmit(() => navigate(paths.discovery))

  return (
    <>
      <title>Entrar · BookMatch</title>
      <div className="mx-auto flex min-h-svh w-full max-w-[430px] flex-col bg-auth-card font-sans text-auth-ink">
        <SignInHeader />
        <SignInHero />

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

          <FormField
            control={form.control}
            name="identity"
            id="signin-identity"
            label="E-mail ou usuário"
            placeholder="voce@exemplo.com"
            autoComplete="username"
            labelClassName={fieldLabelClassName}
            fieldClassName={fieldClassName}
            errorClassName={fieldErrorClassName}
          />

          <div className="grid gap-2">
            <div className="flex items-baseline justify-between gap-4">
              <label
                className={fieldLabelClassName}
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
              fieldClassName={cn(fieldClassName, 'pr-[52px]')}
              errorClassName={fieldErrorClassName}
              endAdornment={
                <button
                  className="absolute top-1 right-1 flex size-11 items-center justify-center rounded-[10px] text-auth-muted transition hover:text-auth-accent focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-auth-focus"
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" className="size-5" />
                  ) : (
                    <Eye aria-hidden="true" className="size-5" />
                  )}
                </button>
              }
            />
          </div>

          <AuthButton className="h-[52px] shadow-none" type="submit">
            Entrar
          </AuthButton>

          <div className="flex items-center gap-4">
            <span className="h-px flex-1 bg-auth-divider" />
            <span className="text-[13px] text-auth-muted">ou</span>
            <span className="h-px flex-1 bg-auth-divider" />
          </div>

          <GoogleSignInButton onClick={() => navigate(paths.discovery)} />
        </form>

        <SignInFooter />
      </div>
    </>
  )
}
