import { Link } from 'react-router'

import { paths } from '@/app/router/paths'

export function SignInFooter() {
  return (
    <footer className="mt-auto flex flex-col gap-3.5">
      <p className="m-0 text-center text-sm text-auth-muted">
        Ainda não tem conta?{' '}
        <Link
          className="rounded-sm font-semibold text-auth-link underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-focus"
          to={paths.signUp}
        >
          Faça seu cadastro
        </Link>
      </p>

      <section className="mx-4 mb-4 flex items-center gap-4 overflow-hidden rounded-3xl bg-auth-highlight px-5 py-4">
        <div aria-hidden="true" className="flex w-[116px] flex-none flex-col">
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
          <p className="m-0 text-sm leading-[1.3] font-semibold">
            Sem pagamentos.
          </p>
          <p className="m-0 text-[13px] leading-[1.4] text-auth-label">
            Combine a entrega pelo chat, em um local público.
          </p>
        </div>
      </section>
    </footer>
  )
}
