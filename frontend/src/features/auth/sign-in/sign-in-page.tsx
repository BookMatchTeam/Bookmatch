import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'

import { paths } from '@/app/router/paths'
import { FormField, useZodForm } from '@/components/form'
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

import { signInSchema } from './sign-in.schema'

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
      <AuthPageShell
        eyebrow="EMPRÉSTIMOS, DOAÇÕES E TROCAS"
        title="Cada livro, uma nova história."
        footer={
          <AuthPageFooter
            invite={{
              prompt: 'Ainda não tem conta?',
              linkLabel: 'Faça seu cadastro',
              to: paths.signUp,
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

          <FormField
            control={form.control}
            name="identity"
            id="signin-identity"
            label="E-mail ou usuário"
            placeholder="voce@exemplo.com"
            autoComplete="username"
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
              fieldClassName={cn(authFieldClassName, 'pr-[52px]')}
              errorClassName={authFieldErrorClassName}
              endAdornment={
                <PasswordVisibilityToggle
                  visible={showPassword}
                  onToggle={() => setShowPassword((visible) => !visible)}
                />
              }
            />
          </div>

          <AuthButton size="comfortable" type="submit">
            Entrar
          </AuthButton>

          <OrDivider />

          <GoogleSignInButton onClick={() => navigate(paths.discovery)} />
        </form>
      </AuthPageShell>
    </>
  )
}
