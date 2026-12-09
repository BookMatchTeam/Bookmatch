/**
 * Abajur decorativo do card da estante. Fica pendurado perto do topo do card,
 * alinhado ao gato: como as lombadas têm largura fixa e a fileira é
 * centralizada, o gato fica sempre 37px à direita do centro do card. O fio
 * sobe além do card e é cortado pelo `overflow-hidden` dele.
 */
export function ShelfLamp() {
  return (
    <span className="pointer-events-none absolute top-7 left-[calc(50%+37px)] z-20 w-11 -translate-x-1/2">
      <span className="absolute bottom-full left-1/2 -ml-px h-[300px] w-0.5 bg-auth-shelf" />
      <svg
        className="relative z-10 block"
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
      <span className="shelf-lamp-beam absolute top-full left-1/2 -mt-2 -ml-[150px] h-[260px] w-[300px]" />
    </span>
  )
}
