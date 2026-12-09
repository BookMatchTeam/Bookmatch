type Book = {
  width: number
  height: number
  color: string
  className?: string
}

// Cores da ilustração da estante, iguais nos temas claro e escuro, como as
// dos SVGs da marca.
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

export function SignInHero() {
  return (
    <section className="mx-4 flex flex-col gap-3.5 overflow-hidden rounded-3xl bg-auth-highlight px-5 pt-5">
      <div className="flex flex-col gap-1">
        <p className="m-0 text-[11px] font-semibold tracking-[1.4px] text-auth-accent">
          EMPRÉSTIMOS, DOAÇÕES E TROCAS
        </p>
        <p className="m-0 text-xl leading-[1.2] font-semibold tracking-[-0.4px]">
          Cada livro, uma nova história.
        </p>
      </div>

      <div aria-hidden="true" className="flex flex-col">
        <div className="flex items-end justify-center gap-[3px]">
          {booksBeforeCat.map(renderBook)}
          <img
            className="relative z-10 -mb-[27px] ml-1 block h-20 w-[118px]"
            src="/brand/bookmatch-login-top.svg"
            width="118"
            height="80"
            alt=""
          />
          {booksAfterCat.map(renderBook)}
        </div>
        <div className="-mx-5 h-2 bg-auth-shelf" />
        <div className="h-3.5" />
      </div>
    </section>
  )
}

function renderBook(book: Book, index: number) {
  return (
    <div
      key={`${book.color}-${index}`}
      className={`rounded-[3px] ${book.className ?? ''}`}
      style={{
        width: book.width,
        height: book.height,
        backgroundColor: book.color,
      }}
    />
  )
}
