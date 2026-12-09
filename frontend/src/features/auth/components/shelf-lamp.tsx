/**
 * Abajur decorativo sobre o gato da estante. Fica preso ao gato, e não ao
 * card, para acompanhá-lo sem cálculo em JavaScript. O fio sobe além do card
 * e é cortado pelo `overflow-hidden` dele.
 */
export function ShelfLamp() {
  return (
    <span className="pointer-events-none absolute bottom-[calc(100%+6px)] left-[45%] w-11 -translate-x-1/2">
      <span className="absolute bottom-full left-1/2 -ml-px h-[300px] w-0.5 bg-auth-shelf" />
      <svg
        className="block"
        viewBox="0 0 40 28"
        width="44"
        height="30"
        aria-hidden="true"
      >
        <path
          d="M8 16 L13 0 H27 L32 16 Z"
          fill="var(--auth-lamp-shade)"
          stroke="var(--auth-shelf)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle className="shelf-lamp-bulb" cx="20" cy="19" r="5" />
      </svg>
      <span className="shelf-lamp-beam absolute top-full left-1/2 -mt-1 -ml-[92px] h-[150px] w-[184px]" />
    </span>
  )
}
