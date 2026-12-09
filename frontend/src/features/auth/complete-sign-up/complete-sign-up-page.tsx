import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { paths } from '@/app/router/paths'
import { FormField, useZodForm } from '@/components/form'
import { AuthButton } from '@/features/auth/components/auth-button'
import {
  authFieldClassName,
  authFieldErrorClassName,
  authFieldLabelClassName,
  authStateContentClassName,
  authStateFieldClassName,
  authStateItemClassName,
  authTermsLinkClassName,
} from '@/features/auth/components/auth-form-styles'
import { AuthPageShell } from '@/features/auth/components/auth-page-shell'
import { startGoogleSignIn } from '@/features/auth/api/google-sign-in'
import { brazilianStates } from '@/shared/constants/brazilian-states'
import { isApiError } from '@/services/api'
import {
  useCompleteGoogleSignUp,
  useGoogleSignUp,
} from './complete-sign-up.queries'
import {
  completeSignUpSchema,
  type CompleteSignUpData,
  type CompleteSignUpInput,
} from './complete-sign-up.schema'

const stateOptions = brazilianStates.map(({ uf }) => ({
  value: uf,
  label: uf,
}))
const errorFields = {
  INVALID_NAME: 'name',
  INVALID_CITY: 'city',
  INVALID_STATE: 'state',
  TERMS_NOT_ACCEPTED: 'acceptedTerms',
} as const satisfies Record<string, keyof CompleteSignUpInput>

const alertClassName =
  'm-0 rounded-xl bg-auth-soft-surface p-3 text-sm leading-[1.5] text-auth-danger'
const expiredMessage =
  'O tempo para concluir seu cadastro acabou. Entre com o Google novamente.'
const emailTakenMessage =
  'Este e-mail já foi cadastrado. Entre com o Google novamente.'

/** O destino vem da API já filtrado; aqui só um caminho interno passa. */
function getRedirectPath(from: string | undefined) {
  return from?.startsWith('/') && !from.startsWith('//')
    ? from
    : paths.discovery
}

export function CompleteSignUpPage() {
  const navigate = useNavigate()
  const signUp = useGoogleSignUp()
  const complete = useCompleteGoogleSignUp()
  const [flowError, setFlowError] = useState<string | null>(null)
  const initialized = useRef(false)
  const form = useZodForm(completeSignUpSchema, {
    defaultValues: { name: '', city: '', state: '', acceptedTerms: false },
  })

  useEffect(() => {
    if (signUp.data && !initialized.current) {
      form.setValue('name', signUp.data.name)
      initialized.current = true
    }
  }, [signUp.data, form])

  const submit = form.handleSubmit(async (data: CompleteSignUpData) => {
    setFlowError(null)
    form.clearErrors()
    try {
      await complete.mutateAsync(data)
      navigate(getRedirectPath(signUp.data?.from), { replace: true })
    } catch (error) {
      const code = isApiError(error) ? error.code : undefined
      if (code === 'GOOGLE_SIGN_UP_EXPIRED') {
        setFlowError(expiredMessage)
      } else if (code === 'EMAIL_ALREADY_REGISTERED') {
        setFlowError(emailTakenMessage)
      } else if (isApiError(error) && code && code in errorFields) {
        const field = errorFields[code as keyof typeof errorFields]
        form.setError(field, { message: error.message }, { shouldFocus: true })
      } else {
        form.setError('root', {
          message: isApiError(error)
            ? error.message
            : 'Não foi possível concluir o cadastro. Tente novamente.',
        })
      }
    }
  })

  const expired =
    signUp.isError &&
    isApiError(signUp.error) &&
    signUp.error.code === 'GOOGLE_SIGN_UP_EXPIRED'
  const loadingError = signUp.isError && !expired
  const pending = form.formState.isSubmitting || complete.isPending

  return (
    <>
      <title>Completar cadastro · BookMatch</title>
      <AuthPageShell
        eyebrow="FALTA POUCO"
        title="Seu próximo capítulo começa aqui."
      >
        <div className="flex flex-1 flex-col gap-5 px-6 pt-[22px] pb-6">
          <h1 className="m-0 text-[28px] font-semibold">Complete seu cadastro</h1>
          {signUp.isPending ? <p role="status">Carregando…</p> : null}
          {loadingError ? (
            <div className="grid gap-4">
              <p
                className={alertClassName}
                role="alert"
              >
                Não foi possível carregar seu cadastro. Tente novamente.
              </p>
              <AuthButton type="button" onClick={() => signUp.refetch()}>
                Tentar novamente
              </AuthButton>
            </div>
          ) : null}
          {expired || flowError ? (
            <div className="grid gap-4">
              <p
                className={alertClassName}
                role="alert"
              >
                {flowError ?? expiredMessage}
              </p>
              <AuthButton
                type="button"
                onClick={() => startGoogleSignIn(signUp.data?.from)}
              >
                Entrar com Google novamente
              </AuthButton>
            </div>
          ) : null}
          {signUp.data && !flowError && !signUp.isError ? (
            <form className="flex flex-col gap-5" onSubmit={submit} noValidate>
              <div>
                <p className={authFieldLabelClassName}>E-mail</p>
                <p className="m-0 text-sm text-auth-ink">{signUp.data.email}</p>
              </div>
              <FormField
                control={form.control}
                name="name"
                id="google-name"
                label="Nome completo"
                autoComplete="name"
                maxLength={100}
                disabled={pending}
                labelClassName={authFieldLabelClassName}
                fieldClassName={authFieldClassName}
                errorClassName={authFieldErrorClassName}
              />
              <FormField
                control={form.control}
                name="city"
                id="google-city"
                label="Cidade"
                autoComplete="address-level2"
                maxLength={100}
                disabled={pending}
                labelClassName={authFieldLabelClassName}
                fieldClassName={authFieldClassName}
                errorClassName={authFieldErrorClassName}
              />
              <FormField
                control={form.control}
                name="state"
                as="select"
                id="google-state"
                label="Estado"
                placeholder="UF"
                options={stateOptions}
                disabled={pending}
                labelClassName={authFieldLabelClassName}
                fieldClassName={authStateFieldClassName}
                contentClassName={authStateContentClassName}
                itemClassName={authStateItemClassName}
                errorClassName={authFieldErrorClassName}
              />
              <FormField
                control={form.control}
                name="acceptedTerms"
                id="google-terms"
                type="checkbox"
                className="grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1"
                labelClassName="col-start-2 block text-sm leading-[1.45] font-normal text-auth-label"
                fieldClassName="col-start-1 row-start-1 m-0 size-[22px] min-w-[22px] rounded accent-auth-accent"
                disabled={pending}
                label={
                  <span>
                    Li e concordo com os{' '}
                    <a className={authTermsLinkClassName} href="#termos-de-uso">
                      termos de uso
                    </a>{' '}
                    e a{' '}
                    <a
                      className={authTermsLinkClassName}
                      href="#politica-de-privacidade"
                    >
                      política de privacidade
                    </a>
                    .
                  </span>
                }
                errorClassName="col-span-2 text-xs text-auth-danger"
              />
              {form.formState.errors.root?.message ? (
                <p
                  className={alertClassName}
                  role="alert"
                >
                  {form.formState.errors.root.message}
                </p>
              ) : null}
              <AuthButton type="submit" disabled={pending}>
                {pending ? 'Concluindo…' : 'Concluir cadastro'}
              </AuthButton>
            </form>
          ) : null}
        </div>
      </AuthPageShell>
    </>
  )
}
