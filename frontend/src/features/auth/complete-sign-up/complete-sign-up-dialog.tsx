import { MapPin } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router'

import { paths } from '@/app/router/paths'
import { FormField, useZodForm } from '@/components/form'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { startGoogleSignIn } from '@/features/auth/api/google-sign-in'
import { useSignOutMutation } from '@/features/auth/api/session.queries'
import { AuthButton } from '@/features/auth/components/auth-button'
import {
  authFieldClassName,
  authFieldErrorClassName,
  authFieldLabelClassName,
  authTermsLinkClassName,
} from '@/features/auth/components/auth-form-styles'
import { LocationFields } from '@/features/auth/components/location-fields'
import { useAuthTheme } from '@/features/auth/hooks/use-auth-theme'
import { accountFieldsSchema } from '@/features/auth/schemas/account-fields.schema'
import { cn } from '@/lib/utils'
import { isApiError } from '@/services/api'

import type { GoogleSignUpState } from './complete-sign-up.api'
import {
  useCompleteGoogleSignUp,
  type CompletedSignUp,
} from './complete-sign-up.queries'
import {
  completeSignUpSchema,
  type CompleteSignUpData,
  type CompleteSignUpInput,
} from './complete-sign-up.schema'
import { ProfilePhotoPicker } from './components/profile-photo-picker'
import { usePhotoPreview } from './use-photo-preview'

const errorFields = {
  INVALID_NAME: 'name',
  INVALID_CITY: 'city',
  TERMS_NOT_ACCEPTED: 'acceptedTerms',
} as const satisfies Record<string, keyof CompleteSignUpInput>

const alertClassName =
  'm-0 rounded-xl bg-auth-soft-surface p-3 text-sm leading-normal text-auth-danger'
const flowMessages: Record<string, string> = {
  GOOGLE_SIGN_UP_EXPIRED:
    'O tempo para concluir seu cadastro acabou. Entre com o Google novamente.',
  EMAIL_ALREADY_REGISTERED:
    'Este e-mail já foi cadastrado. Entre com o Google novamente.',
}

function getFirstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? ''
}

interface CompleteSignUpDialogProps {
  signUp: GoogleSignUpState
  onComplete: (result: CompletedSignUp) => void
}

/**
 * Pop-up obrigatório que conclui o cadastro pelo Google, aberto sobre a área
 * logada. Não fecha com Esc nem com clique fora: a pessoa só sai dele
 * concluindo o cadastro ou saindo da conta.
 */
export function CompleteSignUpDialog({
  signUp,
  onComplete,
}: CompleteSignUpDialogProps) {
  const { isDark } = useAuthTheme()
  const navigate = useNavigate()
  // O foco começa no próprio pop-up, para não destacar a foto, que é opcional.
  const popupRef = useRef<HTMLDivElement>(null)
  const photoInputId = useId()
  const photo = usePhotoPreview()
  const complete = useCompleteGoogleSignUp()
  const signOut = useSignOutMutation()
  const [flowError, setFlowError] = useState<string | null>(null)
  // O nome vem do Google e só aparece para edição se não for aceito.
  const [nameEditable, setNameEditable] = useState(
    () => !accountFieldsSchema.shape.name.safeParse(signUp.name).success,
  )
  const form = useZodForm(completeSignUpSchema, {
    defaultValues: {
      name: signUp.name,
      state: '',
      city: null,
      acceptedTerms: false,
    },
  })

  const submit = form.handleSubmit(async (data: CompleteSignUpData) => {
    setFlowError(null)
    form.clearErrors()
    try {
      onComplete(await complete.mutateAsync({ data, photo: photo.file }))
    } catch (error) {
      const code = isApiError(error) ? error.code : undefined
      if (code && code in flowMessages) {
        setFlowError(flowMessages[code])
      } else if (isApiError(error) && code && code in errorFields) {
        const field = errorFields[code as keyof typeof errorFields]
        if (field === 'name') setNameEditable(true)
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

  const pending =
    form.formState.isSubmitting || complete.isPending || signOut.isPending
  // A foto ainda sendo reduzida não pode ficar de fora do envio.
  const submitDisabled = pending || photo.resizing || !form.formState.isValid
  const firstName = getFirstName(signUp.name)

  return (
    <Dialog open disablePointerDismissal>
      <DialogContent
        ref={popupRef}
        initialFocus={popupRef}
        className={cn(
          'auth-screen top-auto bottom-0 left-0 max-h-[92dvh] w-full max-w-none translate-x-0 translate-y-0 gap-4.5 overflow-y-auto rounded-t-[28px] rounded-b-none bg-auth-card px-6 pt-7 pb-7 text-auth-ink shadow-2xl ring-0 data-open:slide-in-from-bottom-8 data-open:zoom-in-100 sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[28px] sm:data-open:slide-in-from-bottom-0 sm:data-open:zoom-in-95',
          isDark ? 'auth-dark' : 'auth-light',
        )}
        overlayClassName="bg-primary/55 dark:bg-black/60 supports-backdrop-filter:backdrop-blur-none"
        showCloseButton={false}
      >
        <div className="flex items-center gap-4">
          <ProfilePhotoPicker
            inputId={photoInputId}
            previewUrl={photo.previewUrl}
            onChoose={photo.choose}
            disabled={pending}
          />
          <div className="flex min-w-0 flex-col gap-0.5">
            <DialogTitle className="text-[22px] leading-tight font-semibold tracking-tight text-auth-ink">
              {firstName ? `Falta pouco, ${firstName}!` : 'Falta pouco!'}
            </DialogTitle>
            <p className="m-0 truncate text-[13px] text-auth-muted">
              {signUp.email}
            </p>
            <p className="m-0 mt-0.5 text-[13px] text-auth-muted">
              <label
                className="cursor-pointer font-semibold text-auth-link"
                htmlFor={photoInputId}
              >
                {photo.previewUrl ? 'Trocar foto' : 'Adicionar foto'}
              </label>{' '}
              · opcional
            </p>
            {photo.error ? (
              <p className="m-0 mt-0.5 text-xs text-auth-danger" role="alert">
                {photo.error}
              </p>
            ) : null}
          </div>
        </div>

        <DialogDescription className="m-0 text-[15px] leading-normal text-auth-label">
          Para mostrar livros e leitores perto de você, precisamos saber onde
          você está.
        </DialogDescription>

        {flowError ? (
          <div className="grid gap-4">
            <p className={alertClassName} role="alert">
              {flowError}
            </p>
            <AuthButton
              type="button"
              size="comfortable"
              onClick={() => startGoogleSignIn(signUp.from)}
            >
              Entrar com Google novamente
            </AuthButton>
          </div>
        ) : (
          <form className="flex flex-col gap-4.5" onSubmit={submit} noValidate>
            {nameEditable ? (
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
            ) : null}

            <fieldset className="m-0 flex min-w-0 flex-col gap-2.5 border-0 p-0">
              <legend className="mb-2.5 p-0 text-[15px] font-semibold text-auth-ink">
                Onde você mora{' '}
                <span className="font-medium text-auth-muted">· obrigatório</span>
              </legend>
              <LocationFields
                control={form.control}
                setValue={form.setValue}
                idPrefix="google"
                disabled={pending}
              />
              <p className="m-0 flex items-start gap-2 text-[13px] leading-[1.45] text-auth-muted">
                <MapPin
                  className="mt-px size-4 flex-none text-auth-accent"
                  aria-hidden="true"
                />
                Só a cidade fica pública. Não pedimos seu endereço.
              </p>
            </fieldset>

            <FormField
              control={form.control}
              name="acceptedTerms"
              id="google-terms"
              type="checkbox"
              className="grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1"
              labelClassName="col-start-2 block text-sm leading-[1.45] font-normal text-auth-label"
              fieldClassName="col-start-1 row-start-1 m-0 size-5.5 min-w-5.5 rounded accent-auth-accent"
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
              <p className={alertClassName} role="alert">
                {form.formState.errors.root.message}
              </p>
            ) : null}

            <AuthButton
              className="disabled:bg-auth-divider disabled:text-auth-muted disabled:opacity-100"
              type="submit"
              size="comfortable"
              disabled={submitDisabled}
            >
              {complete.isPending ? 'Concluindo…' : 'Concluir cadastro'}
            </AuthButton>
          </form>
        )}

        <div className="grid gap-1 text-center">
          <p className="m-0 text-sm text-auth-muted">
            Não é você?{' '}
            <button
              className="cursor-pointer rounded-sm border-0 bg-transparent p-0 font-semibold text-auth-link underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-focus disabled:cursor-default"
              type="button"
              disabled={pending}
              onClick={() =>
                signOut.mutate(undefined, {
                  // Sem sessão, nada mais redesenha a área logada: a saída
                  // leva direto para o login.
                  onSuccess: () => navigate(paths.signIn, { replace: true }),
                })
              }
            >
              {signOut.isPending ? 'Saindo…' : 'Sair da conta'}
            </button>
          </p>
          {signOut.isError ? (
            <p className="m-0 text-xs text-auth-danger" role="alert">
              Não foi possível sair. {signOut.error.message}
            </p>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}
