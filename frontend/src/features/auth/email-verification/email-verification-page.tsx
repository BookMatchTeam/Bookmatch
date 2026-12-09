import { useEffect, useState, type FormEvent } from 'react'
import { CircleAlert } from 'lucide-react'
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router'

import { paths } from '@/app/router/paths'
import { FormField, useZodForm } from '@/components/form'
import { AuthButton } from '@/features/auth/components/auth-button'
import { authButtonVariants } from '@/features/auth/components/auth-button-variants'
import {
  authFieldClassName,
  authFieldLabelClassName,
} from '@/features/auth/components/auth-form-styles'
import { AuthPageFooter } from '@/features/auth/components/auth-page-footer'
import { AuthPageShell } from '@/features/auth/components/auth-page-shell'
import {
  formatCountdown,
  useResendCountdown,
} from '@/features/auth/hooks/use-resend-countdown'
import { cn } from '@/lib/utils'
import { isApiError } from '@/services/api'

import {
  useResendVerificationCodeMutation,
  useVerifyEmailMutation,
} from './email-verification.queries'
import {
  emailVerificationSchema,
  type EmailVerificationFormData,
} from './email-verification.schema'

type VerificationLocationState = {
  codeWasJustSent?: boolean
  /** Aviso de quem chega aqui pelo login de uma conta pendente. */
  notice?: string
}

const codeErrorCodes = new Set([
  'VALIDATION_ERROR',
  'INVALID_VERIFICATION_CODE',
  'VERIFICATION_CODE_EXPIRED',
  'VERIFICATION_CODE_ATTEMPTS_EXCEEDED',
])

const shelfTexts = {
  eyebrow: 'SÓ FALTA UM PASSO',
  title: 'Sua estante já está quase pronta.',
}

const codeFieldClassName = cn(
  authFieldClassName,
  'h-[60px] pl-[0.35em] text-center text-2xl font-semibold tracking-[0.35em] tabular-nums aria-invalid:border-2',
)

// O campo aceita só números: bloqueia o que não for dígito ao digitar.
function blockNonDigits(event: FormEvent<HTMLInputElement>) {
  const data = (event.nativeEvent as InputEvent).data

  if (data && /\D/.test(data)) event.preventDefault()
}

export function EmailVerificationPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const email = searchParams.get('email')?.trim() ?? ''
  const locationState = location.state as VerificationLocationState | null
  const notice = locationState?.notice
  const countdown = useResendCountdown(Boolean(locationState?.codeWasJustSent))
  const [resendFeedback, setResendFeedback] = useState<{
    kind: 'success' | 'error'
    message: string
  }>()
  const verifyMutation = useVerifyEmailMutation()
  const resendMutation = useResendVerificationCodeMutation()
  const form = useZodForm(emailVerificationSchema, {
    defaultValues: { code: '' },
  })

  useEffect(() => {
    if (!locationState?.codeWasJustSent) return

    navigate(`${location.pathname}${location.search}`, {
      replace: true,
      state: null,
    })
  }, [location.pathname, location.search, locationState, navigate])

  const handleSubmit = form.handleSubmit(
    async ({ code }: EmailVerificationFormData) => {
      form.clearErrors()

      try {
        await verifyMutation.mutateAsync({ email, code })
        navigate(paths.signIn, {
          replace: true,
          state: {
            notice: 'E-mail confirmado. Sua conta está pronta para entrar.',
          },
        })
      } catch (error) {
        if (isApiError(error) && error.code === 'EMAIL_ALREADY_VERIFIED') {
          navigate(paths.signIn, {
            replace: true,
            state: { notice: 'Este e-mail já foi confirmado. Faça seu login.' },
          })
          return
        }

        if (
          isApiError(error) &&
          error.code &&
          codeErrorCodes.has(error.code)
        ) {
          form.setError(
            'code',
            { message: error.message },
            { shouldFocus: true },
          )
          return
        }

        form.setError('root', {
          message: isApiError(error)
            ? error.message
            : 'Não foi possível confirmar o código. Tente novamente.',
        })
      }
    },
  )

  async function handleResend() {
    setResendFeedback(undefined)

    try {
      await resendMutation.mutateAsync({ email })
      form.resetField('code')
      countdown.start()
      setResendFeedback({
        kind: 'success',
        message: 'Se a conta estiver pendente, um novo código foi enviado.',
      })
    } catch (error) {
      if (
        isApiError(error) &&
        error.code === 'VERIFICATION_CODE_RESEND_TOO_SOON'
      ) {
        countdown.start()
      }

      setResendFeedback({
        kind: 'error',
        message: isApiError(error)
          ? error.message
          : 'Não foi possível reenviar o código. Tente novamente.',
      })
    }
  }

  const footer = (
    <AuthPageFooter
      invite={{
        prompt: 'E-mail errado?',
        linkLabel: 'Usar outro e-mail',
        to: paths.signUp,
      }}
      cardTitle="Não chegou?"
      cardText="Olhe também a caixa de spam. O código pode levar um minuto."
    />
  )

  if (!email) {
    return (
      <>
        <title>Confirmar e-mail · BookMatch</title>
        <AuthPageShell {...shelfTexts} footer={footer}>
          <div className="flex flex-col gap-5 px-6 pt-[22px] pb-6">
            <div className="flex flex-col gap-1.5">
              <h1 className="m-0 text-[28px] leading-[1.15] font-semibold tracking-[-0.6px]">
                Confirme seu e-mail
              </h1>
              <p className="m-0 text-[15px] leading-[1.45] text-auth-muted">
                Não encontramos o e-mail que deve ser confirmado. Volte ao
                cadastro para solicitar um novo código.
              </p>
            </div>
            <Link
              className={authButtonVariants({ size: 'comfortable' })}
              to={paths.signUp}
            >
              Voltar para criar conta
            </Link>
          </div>
        </AuthPageShell>
      </>
    )
  }

  const submitting = form.formState.isSubmitting || verifyMutation.isPending
  const resendDisabled =
    resendMutation.isPending || countdown.secondsRemaining > 0

  return (
    <>
      <title>Confirmar e-mail · BookMatch</title>
      <AuthPageShell {...shelfTexts} footer={footer}>
        <form
          className="flex flex-col gap-5 px-6 pt-[22px] pb-6"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="flex flex-col gap-1.5">
            <h1 className="m-0 text-[28px] leading-[1.15] font-semibold tracking-[-0.6px]">
              Confirme seu e-mail
            </h1>
            <p className="m-0 text-[15px] leading-[1.45] text-auth-muted">
              Digite o código de 6 dígitos enviado para{' '}
              <strong className="font-semibold [overflow-wrap:anywhere] text-auth-ink">
                {email}
              </strong>
              . Ele vale por 15 minutos.
            </p>
          </div>

          {notice ? (
            <p
              className="m-0 rounded-[10px] bg-auth-soft-surface px-3 py-2.5 text-[13px] leading-[1.45] text-auth-ink"
              role="status"
            >
              {notice}
            </p>
          ) : null}

          <FormField
            control={form.control}
            name="code"
            id="email-verification-code"
            label="Código de verificação"
            placeholder="000000"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            pattern="[0-9]{6}"
            onBeforeInput={blockNonDigits}
            disabled={submitting}
            labelClassName={authFieldLabelClassName}
            fieldClassName={codeFieldClassName}
            errorClassName="flex items-start gap-1.5 text-[13px] leading-[1.45] text-auth-danger"
            errorIcon={
              <CircleAlert
                aria-hidden="true"
                className="mt-px size-4 flex-none"
              />
            }
          />

          {form.formState.errors.root?.message ? (
            <p
              className="m-0 rounded-[10px] bg-auth-soft-surface px-3 py-2.5 text-[13px] leading-[1.45] text-auth-danger"
              role="alert"
            >
              {form.formState.errors.root.message}
            </p>
          ) : null}

          <AuthButton size="comfortable" type="submit" disabled={submitting}>
            {submitting ? 'Confirmando…' : 'Confirmar e-mail'}
          </AuthButton>

          <AuthButton
            className="text-[15px] disabled:text-auth-muted disabled:opacity-100"
            variant="outline"
            size="comfortable"
            type="button"
            onClick={handleResend}
            disabled={resendDisabled}
          >
            {resendMutation.isPending
              ? 'Reenviando…'
              : countdown.secondsRemaining > 0
                ? `Reenviar código em ${formatCountdown(countdown.secondsRemaining)}`
                : 'Reenviar código'}
          </AuthButton>

          {resendFeedback ? (
            <p
              className={cn(
                'm-0 text-[13px] leading-[1.45]',
                resendFeedback.kind === 'error'
                  ? 'text-auth-danger'
                  : 'rounded-[10px] bg-auth-success-surface px-3 py-2.5 text-auth-success-ink',
              )}
              role={resendFeedback.kind === 'error' ? 'alert' : 'status'}
            >
              {resendFeedback.message}
            </p>
          ) : null}
        </form>
      </AuthPageShell>
    </>
  )
}
