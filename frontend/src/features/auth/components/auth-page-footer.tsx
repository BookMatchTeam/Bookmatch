import { Link } from 'react-router'

type FooterInvite = {
  prompt: string
  linkLabel: string
  to: string
  state?: { from?: string }
}

/**
 * Rodapé das telas com `AuthPageShell`: o convite para outra tela (opcional)
 * e o card do gato amarelo.
 */
export function AuthPageFooter({
  invite,
  cardTitle = 'Sem pagamentos.',
  cardText = 'Combine a entrega pelo chat, em um local público.',
}: {
  invite?: FooterInvite
  cardTitle?: string
  cardText?: string
}) {
  return (
    <footer className="mt-auto flex flex-col gap-3.5">
      {invite ? (
        <p className="m-0 text-center text-sm text-auth-muted">
          {invite.prompt}{' '}
          <Link
            className="rounded-sm font-semibold text-auth-link underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-focus"
            to={invite.to}
            state={invite.state}
          >
            {invite.linkLabel}
          </Link>
        </p>
      ) : null}

      <section className="mx-4 mb-4 flex items-center gap-4 overflow-hidden rounded-3xl bg-auth-illustration px-5 py-4">
        <div className="flex w-[116px] flex-none flex-col">
          <img
            className="relative z-10 mx-1.5 -mb-4 block h-16 w-[104px]"
            src="/brand/bookmatch-login-bottom.svg"
            width="104"
            height="64"
            alt=""
          />
          <div className="h-1.5 rounded-[3px] bg-auth-shelf" />
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="m-0 text-sm leading-[1.3] font-semibold">{cardTitle}</p>
          <p className="m-0 text-[13px] leading-[1.4] text-auth-label">
            {cardText}
          </p>
        </div>
      </section>
    </footer>
  )
}
