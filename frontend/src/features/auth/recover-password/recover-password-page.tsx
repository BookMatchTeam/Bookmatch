import { useEffect, useRef, useState } from 'react'
import { MailCheck, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router'

import { paths } from '@/app/router/paths'
import { FormField, useZodForm } from '@/components/form'
import { AuthButton } from '@/features/auth/components/auth-button'
import { authButtonVariants } from '@/features/auth/components/auth-button-variants'
import {
  authFieldClassName,
  authFieldErrorClassName,
  authFieldLabelClassName,
} from '@/features/auth/components/auth-form-styles'
import { AuthPageFooter } from '@/features/auth/components/auth-page-footer'
import { AuthPageShell } from '@/features/auth/components/auth-page-shell'
import {
  formatCountdown,
  useResendCountdown,
} from '@/features/auth/hooks/use-resend-countdown'

import {
  recoverPasswordSchema,
  type RecoverPasswordFormData,
} from './recover-password.schema'

type Step = 'request' | 'sent'

export function RecoverPasswordPage() {
  const [step, setStep] = useState<Step>('request')
  const [sentTo, setSentTo] = useState('')
  const [resent, setResent] = useState(false)
  const countdown = useResendCountdown()
  // Alvo do foco depois que a pessoa troca de etapa (null no carregamento).
  const [focusTarget, setFocusTarget] = useState<Step | null>(null)
  const sentHeadingRef = useRef<HTMLHeadingElement>(null)
  const form = useZodForm(recoverPasswordSchema, {
    defaultValues: { email: '' },
  })

  // Ao trocar de etapa, o foco vai para o título da confirmação ou de volta
  // para o campo de e-mail.
  useEffect(() => {
    if (focusTarget === 'sent') sentHeadingRef.current?.focus()
    else if (focusTarget === 'request') form.setFocus('email')
  }, [focusTarget, form])

  // Recuperação ainda sem integração com a API: só mostra a confirmação.
  const handleSubmit = form.handleSubmit(
    ({ email }: RecoverPasswordFormData) => {
      setSentTo(email)
      setResent(false)
      setStep('sent')
      setFocusTarget('sent')
      countdown.start()
    },
  )

  function handleResend() {
    setResent(true)
    countdown.start()
  }

  function handleUseAnotherEmail() {
    setStep('request')
    setFocusTarget('request')
  }

  const canResend = countdown.secondsRemaining === 0

  return (
    <>
      <title>Recuperar senha · BookMatch</title>
      <AuthPageShell
        eyebrow="VAMOS RECUPERAR SEU ACESSO"
        title="Acontece com todo leitor."
        footer={
          <AuthPageFooter
            invite={
              step === 'request'
                ? {
                    prompt: 'Lembrou a senha?',
                    linkLabel: 'Voltar para o login',
                    to: paths.signIn,
                  }
                : undefined
            }
            cardTitle="Sua estante continua aqui."
            cardText="Livros, trocas e conversas ficam salvos enquanto você recupera o acesso."
          />
        }
      >
        {step === 'request' ? (
          <form
            className="flex flex-col gap-5 px-6 pt-[22px] pb-6"
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="flex flex-col gap-1.5">
              <h1 className="m-0 text-[28px] leading-[1.15] font-semibold tracking-[-0.6px]">
                Esqueceu sua senha?
              </h1>
              <p className="m-0 text-[15px] leading-[1.45] text-auth-muted">
                Informe o e-mail da sua conta. Enviamos um link para você
                criar uma senha nova.
              </p>
            </div>

            <FormField
              control={form.control}
              name="email"
              id="recover-email"
              label="E-mail"
              type="email"
              placeholder="voce@exemplo.com"
              autoComplete="email"
              labelClassName={authFieldLabelClassName}
              fieldClassName={authFieldClassName}
              errorClassName={authFieldErrorClassName}
            />

            <AuthButton size="comfortable" type="submit">
              Enviar link
            </AuthButton>

            <p className="m-0 flex items-start gap-2 text-[13px] leading-[1.45] text-auth-muted">
              <ShieldCheck
                aria-hidden="true"
                className="mt-px size-4 flex-none text-auth-accent"
              />
              Por segurança, só quem acessa esse e-mail consegue trocar a
              senha.
            </p>
          </form>
        ) : (
          <div className="flex flex-col gap-5 px-6 pt-[26px] pb-6">
            <span className="grid size-14 place-items-center rounded-full bg-auth-illustration text-auth-accent">
              <MailCheck
                aria-hidden="true"
                className="size-[26px]"
                strokeWidth={1.8}
              />
            </span>

            <div className="flex flex-col gap-1.5">
              <h1
                ref={sentHeadingRef}
                className="m-0 text-[28px] leading-[1.15] font-semibold tracking-[-0.6px] outline-none"
                tabIndex={-1}
              >
                Confira seu e-mail
              </h1>
              <p className="m-0 text-[15px] leading-[1.45] text-auth-muted">
                Se existir uma conta com{' '}
                <strong className="font-semibold [overflow-wrap:anywhere] text-auth-ink">
                  {sentTo}
                </strong>
                , enviamos um link para criar uma senha nova. Ele pode levar
                alguns minutos e às vezes cai no spam.
              </p>
            </div>

            <Link
              className={authButtonVariants({ size: 'comfortable' })}
              to={paths.signIn}
            >
              Voltar para o login
            </Link>

            <AuthButton
              className="text-[15px] disabled:text-auth-muted disabled:opacity-100"
              variant="outline"
              size="comfortable"
              type="button"
              onClick={handleResend}
              disabled={!canResend}
            >
              {canResend
                ? 'Reenviar link'
                : `Reenviar link em ${formatCountdown(countdown.secondsRemaining)}`}
            </AuthButton>

            {resent ? (
              <p
                className="m-0 rounded-[10px] bg-auth-success-surface px-3 py-2.5 text-[13px] leading-[1.45] text-auth-success-ink"
                role="status"
              >
                Se a conta existir, um novo link foi enviado.
              </p>
            ) : null}

            <p className="m-0 text-center text-sm text-auth-muted">
              Digitou errado?{' '}
              <button
                className="rounded-sm border-0 bg-transparent p-0 font-semibold text-auth-link hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-focus"
                type="button"
                onClick={handleUseAnotherEmail}
              >
                Usar outro e-mail
              </button>
            </p>
          </div>
        )}
      </AuthPageShell>
    </>
  )
}
