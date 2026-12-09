import { useState } from 'react'
import { MapPin } from 'lucide-react'
import { useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router'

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
import { AvatarUploadField } from '@/features/auth/components/avatar-upload-field'
import { GoogleSignInButton } from '@/features/auth/components/google-sign-in-button'
import { OrDivider } from '@/features/auth/components/or-divider'
import { PasswordVisibilityToggle } from '@/features/auth/components/password-visibility-toggle'
import { cn } from '@/lib/utils'
import { isApiError } from '@/services/api'
import { brazilianStates } from '@/shared/constants/brazilian-states'

import { PasswordRequirements } from './components/password-requirements'
import { useSignUpMutation } from './sign-up.queries'
import {
  signUpSchema,
  type SignUpFormData,
  type SignUpFormInput,
} from './sign-up.schema'

const stateOptions = brazilianStates.map(({ uf }) => ({
  value: uf,
  label: uf,
}))

const apiErrorFields = {
  INVALID_NAME: 'name',
  INVALID_EMAIL: 'email',
  INVALID_PASSWORD: 'password',
  INVALID_CITY: 'city',
  INVALID_STATE: 'state',
  TERMS_NOT_ACCEPTED: 'acceptedTerms',
  EMAIL_ALREADY_REGISTERED: 'email',
} as const satisfies Record<string, keyof SignUpFormInput>

const stateFieldClassName = cn(
  authFieldClassName,
  'w-full pr-3.5 pl-4 data-[size=default]:h-[52px] data-placeholder:text-auth-muted [&_svg]:text-auth-muted',
)
const stateContentClassName =
  'max-h-56 touch-pan-y overscroll-contain border border-auth-divider bg-auth-card p-1.5 text-auth-ink shadow-[var(--auth-panel-shadow-strong)] ring-1 ring-auth-border/30 [-webkit-overflow-scrolling:touch] [scrollbar-color:var(--auth-border)_transparent] [scrollbar-width:thin]'
const stateItemClassName =
  'min-h-11 rounded-lg px-3 py-2 text-sm text-auth-ink focus:bg-auth-soft-hover focus:text-auth-ink data-selected:bg-auth-soft-surface data-selected:font-semibold data-selected:text-auth-accent [&_svg]:text-auth-accent'
const termsLinkClassName =
  'rounded-sm text-auth-link underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-focus'

export function SignUpPage() {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const signUpMutation = useSignUpMutation()
  const form = useZodForm(signUpSchema, {
    defaultValues: {
      name: '',
      email: '',
      password: '',
      city: '',
      state: '',
      acceptedTerms: false,
    },
  })
  const password = useWatch({ control: form.control, name: 'password' })

  const handleSubmit = form.handleSubmit(async (data: SignUpFormData) => {
    form.clearErrors()

    try {
      const response = await signUpMutation.mutateAsync(data)
      const search = new URLSearchParams({ email: response.email })

      navigate(`${paths.emailVerification}?${search.toString()}`, {
        state: { codeWasJustSent: true },
      })
    } catch (error) {
      if (!isApiError(error)) {
        form.setError('root', {
          message: 'Não foi possível criar sua conta. Tente novamente.',
        })
        return
      }

      const field = error.code
        ? apiErrorFields[error.code as keyof typeof apiErrorFields]
        : undefined

      if (field) {
        form.setError(field, { message: error.message }, { shouldFocus: true })
        return
      }

      form.setError('root', { message: error.message })
    }
  })

  const submitting = form.formState.isSubmitting || signUpMutation.isPending

  return (
    <>
      <title>Criar conta · BookMatch</title>
      <AuthPageShell
        eyebrow="HISTÓRIAS BOAS MERECEM CIRCULAR"
        title="Sua estante encontra novas companhias."
        footer={
          <AuthPageFooter
            invite={{
              prompt: 'Já tem uma conta?',
              linkLabel: 'Entrar',
              to: paths.signIn,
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
              Crie sua conta
            </h1>
            <p className="m-0 text-[15px] leading-[1.45] text-auth-muted">
              Seu próximo capítulo começa aqui.
            </p>
          </div>

          <AvatarUploadField />

          <FormField
            control={form.control}
            name="name"
            id="signup-name"
            label="Nome completo"
            placeholder="Como você se chama?"
            autoComplete="name"
            maxLength={100}
            disabled={submitting}
            labelClassName={authFieldLabelClassName}
            fieldClassName={authFieldClassName}
            errorClassName={authFieldErrorClassName}
          />

          <FormField
            control={form.control}
            name="email"
            id="signup-email"
            label="E-mail"
            type="email"
            placeholder="voce@exemplo.com"
            autoComplete="email"
            maxLength={254}
            disabled={submitting}
            labelClassName={authFieldLabelClassName}
            fieldClassName={authFieldClassName}
            errorClassName={authFieldErrorClassName}
          />

          <div className="grid gap-2">
            <FormField
              control={form.control}
              name="password"
              id="signup-password"
              label="Senha"
              type={showPassword ? 'text' : 'password'}
              placeholder="Crie uma senha"
              autoComplete="new-password"
              maxLength={128}
              disabled={submitting}
              labelClassName={authFieldLabelClassName}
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
            <PasswordRequirements
              id="signup-password-requirements"
              password={password}
            />
          </div>

          <div className="grid gap-2">
            <div className="flex items-start gap-3">
              <FormField
                control={form.control}
                name="city"
                id="signup-city"
                className="min-w-0 flex-1"
                label="Cidade"
                placeholder="São Paulo"
                autoComplete="address-level2"
                maxLength={100}
                disabled={submitting}
                labelClassName={authFieldLabelClassName}
                fieldClassName={authFieldClassName}
                errorClassName={authFieldErrorClassName}
              />
              <FormField
                control={form.control}
                name="state"
                as="select"
                id="signup-state"
                className="w-[104px] flex-none"
                label="Estado"
                placeholder="UF"
                options={stateOptions}
                autoComplete="address-level1"
                disabled={submitting}
                labelClassName={authFieldLabelClassName}
                fieldClassName={stateFieldClassName}
                contentClassName={stateContentClassName}
                itemClassName={stateItemClassName}
                errorClassName={authFieldErrorClassName}
              />
            </div>
            <p
              className="m-0 flex items-start gap-2 text-[13px] leading-[1.45] text-auth-muted"
              id="signup-location-hint"
            >
              <MapPin
                aria-hidden="true"
                className="mt-px size-4 flex-none text-auth-accent"
              />
              Só a cidade e o bairro ficam públicos. Não pedimos seu endereço.
            </p>
          </div>

          <FormField
            control={form.control}
            name="acceptedTerms"
            id="signup-terms"
            type="checkbox"
            className="grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1"
            labelClassName="col-start-2 block text-sm leading-[1.45] font-normal text-auth-label"
            fieldClassName="col-start-1 row-start-1 m-0 size-[22px] min-w-[22px] rounded accent-auth-accent"
            errorClassName="col-span-2 text-xs text-auth-danger"
            disabled={submitting}
            label={
              <span>
                Li e concordo com os{' '}
                <a className={termsLinkClassName} href="#termos-de-uso">
                  termos de uso
                </a>{' '}
                e a{' '}
                <a
                  className={termsLinkClassName}
                  href="#politica-de-privacidade"
                >
                  política de privacidade
                </a>
                .
              </span>
            }
          />

          {form.formState.errors.root?.message ? (
            <p
              className="m-0 rounded-xl bg-auth-soft-surface p-3 text-sm leading-[1.5] text-auth-danger"
              role="alert"
            >
              {form.formState.errors.root.message}
            </p>
          ) : null}

          <AuthButton size="comfortable" type="submit" disabled={submitting}>
            {submitting ? 'Criando conta…' : 'Criar conta'}
          </AuthButton>

          <OrDivider />

          {/* Cadastro pelo Google ainda sem integração: mesmo destino do login. */}
          <GoogleSignInButton onClick={() => navigate(paths.discovery)} />
        </form>
      </AuthPageShell>
    </>
  )
}
