import type { ReactNode } from 'react'

import { AuthThemeToggle } from '@/features/auth/components/auth-theme-toggle'
import { ShelfLamp } from '@/features/auth/components/shelf-lamp'

type Book = {
  width: number
  height: number
  color: string
  className?: string
}

// Cores das lombadas: fixas nos dois temas, como as dos SVGs da marca.
const booksBeforeCat: Book[] = [
  { width: 20, height: 62, color: '#219653', className: 'shadow-[inset_0_8px_0_rgba(255,255,255,0.2)]' },
  { width: 24, height: 78, color: '#f2994a', className: 'shadow-[inset_0_10px_0_rgba(255,255,255,0.2)]' },
  { width: 17, height: 56, color: '#f2c94c', className: 'shadow-[inset_0_7px_0_rgba(255,255,255,0.25)]' },
  { width: 22, height: 72, color: '#03223f', className: 'shadow-[inset_0_9px_0_rgba(255,255,255,0.14)]' },
  { width: 18, height: 56, color: '#e6867a', className: 'ml-2.5 origin-bottom-left -rotate-10' },
]

const booksAfterCat: Book[] = [
  { width: 21, height: 70, color: '#17627e', className: 'shadow-[inset_0_9px_0_rgba(255,255,255,0.16)]' },
  { width: 17, height: 52, color: '#219653' },
]

/**
 * Casca das telas de autenticação sem card: cabeçalho com logo e tema,
 * estante ilustrada com a frase da tela, conteúdo e rodapé. Usa a fonte do
 * projeto (Geist).
 */
export function AuthPageShell({
  eyebrow,
  title,
  children,
  footer,
}: {
  eyebrow: string
  title: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <div className="mx-auto flex min-h-svh w-full max-w-[440px] flex-col bg-auth-card font-sans text-auth-ink">
      <header className="flex items-center justify-between px-6 py-3">
        <img
          className="block h-14 w-[69px]"
          src="/brand/bookmatch-full-logo.svg"
          width="69"
          height="56"
          alt="BookMatch"
        />
        <AuthThemeToggle variant="inline" />
      </header>

      <ShelfCard eyebrow={eyebrow} title={title} />

      {children}
      {footer}
    </div>
  )
}

function ShelfCard({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div
      aria-hidden="true"
      className="relative mx-4 flex flex-col gap-3.5 overflow-hidden rounded-3xl bg-auth-illustration px-5 pt-5"
    >
      <div className="flex max-w-[52%] flex-col gap-1">
        <p className="m-0 text-[11px] font-semibold tracking-[1.4px] text-auth-accent">
          {eyebrow}
        </p>
        <p className="m-0 text-xl leading-tight font-semibold tracking-[-0.4px] text-auth-ink">
          {title}
        </p>
      </div>

      <div className="flex flex-col">
        <div className="flex items-end justify-center gap-[3px]">
          {booksBeforeCat.map(renderBook)}
          {/* -mb-[27px]: no SVG a cauda fica abaixo da barriga; assim o gato
              senta na prateleira e a cauda passa pela frente dela. */}
          <span className="relative z-10 -mb-[27px] ml-1 block shrink-0">
            <img
              className="block h-20 w-[118px]"
              src="/brand/bookmatch-login-top.svg"
              width="118"
              height="80"
              alt=""
            />
          </span>
          {booksAfterCat.map(renderBook)}
        </div>
        <div className="relative -mx-5 h-2 bg-auth-shelf" />
        <div className="h-3.5" />
      </div>

      <ShelfLamp />
      <div className="shelf-lamp-glow pointer-events-none absolute inset-x-0 bottom-0 h-[70px]" />
    </div>
  )
}

function renderBook(book: Book, index: number) {
  return (
    <div
      key={`${book.color}-${index}`}
      className={`shrink-0 rounded-[3px] ${book.className ?? ''}`}
      style={{
        width: book.width,
        height: book.height,
        backgroundColor: book.color,
      }}
    />
  )
}
