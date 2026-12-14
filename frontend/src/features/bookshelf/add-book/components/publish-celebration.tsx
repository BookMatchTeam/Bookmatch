import { Heart } from 'lucide-react'
import { useCallback, useEffect, useRef } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { pluralize } from '../../lib/pluralize'
import './publish-celebration.css'
import { ReadingCat } from './reading-cat'

/** Cores da marca usadas no confete. */
const confettiColors = [
  'bg-listing-trade',
  'bg-shelf-yellow',
  'bg-listing-group',
  'bg-listing-donation',
  'bg-listing-loan',
  'bg-shelf-board',
  'bg-brand-gold',
] as const

/** Formatos alternados: livrinho, bolinha e dois quadradinhos. */
const confettiShapes = [
  'h-4.5 w-2 rounded-xs',
  'size-3 rounded-full',
  'size-2.5 rounded-xs',
  'size-2.5 rounded-xs',
] as const

const confetti = Array.from({ length: 20 }, (_, index) =>
  cn(
    'absolute -top-2.5 -left-1.5 opacity-0',
    confettiShapes[index % confettiShapes.length],
    confettiColors[index % confettiColors.length],
  ),
)

const hearts = [
  'size-4 -left-4.5',
  'size-5.5 left-0',
  'size-4 left-4.5',
] as const

const rays = Array.from({ length: 12 }, (_, index) => index * 30)

interface PublishCelebrationProps {
  title: string
  photo: string
  offeredCount: number
  onSeeShelf: () => void
  onAddAnother: () => void
}

interface Runtime {
  timers: number[]
  animations: Animation[]
  blink?: number
}

/**
 * Passo final do cadastro: o livro voa para a estante e o gato comemora.
 * A linha do tempo segue `ANIMACAO.md` do protótipo (cerca de 2,5 s e depois
 * a "tela viva"). Com "reduzir movimento" ligado, mostra direto o fim.
 */
export function PublishCelebration({
  title,
  photo,
  offeredCount,
  onSeeShelf,
  onAddAnother,
}: PublishCelebrationProps) {
  const newBookRef = useRef<HTMLImageElement>(null)
  const flashRef = useRef<HTMLDivElement>(null)
  const raysRef = useRef<SVGSVGElement>(null)
  const shelfRef = useRef<HTMLDivElement>(null)
  const catButtonRef = useRef<HTMLButtonElement>(null)
  const catRef = useRef<SVGSVGElement>(null)
  const burstRef = useRef<HTMLDivElement>(null)
  const heartsRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLDivElement>(null)
  const plusOneRef = useRef<HTMLDivElement>(null)
  const runtime = useRef<Runtime>({ timers: [], animations: [] })

  const stop = useCallback(() => {
    const current = runtime.current

    current.timers.forEach(clearTimeout)
    clearInterval(current.blink)
    current.animations.forEach((animation) => animation.cancel())
    runtime.current = { timers: [], animations: [] }
  }, [])

  const celebrate = useCallback(() => {
    stop()

    const cat = catRef.current
    const elements = [
      newBookRef.current,
      flashRef.current,
      raysRef.current,
      shelfRef.current,
      catButtonRef.current,
      titleRef.current,
      plusOneRef.current,
    ]

    if (!cat || elements.some((element) => !element)) return

    const [newBook, flash, raysSvg, shelf, catButton, titleBlock, plusOne] =
      elements as Element[]

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cat.classList.add('is-open')
      return
    }

    cat.classList.remove('is-open', 'is-happy', 'is-spark', 'is-blink')

    const { timers, animations } = runtime.current
    const later = (ms: number, run: () => void) =>
      timers.push(window.setTimeout(run, ms))
    const play = (
      element: Element,
      keyframes: Keyframe[],
      options: KeyframeAnimationOptions,
    ) => {
      const animation = element.animate(keyframes, { fill: 'both', ...options })

      animations.push(animation)
    }

    // 1. O livro sobe voando e pousa na estante.
    play(
      newBook,
      [
        {
          transform: 'translate(150px, 380px) rotate(28deg) scale(0.55)',
          opacity: 0,
        },
        { offset: 0.15, opacity: 1 },
        {
          offset: 0.55,
          transform: 'translate(40px, -150px) rotate(-14deg) scale(1.08)',
        },
        { offset: 0.8, transform: 'translate(0, 0) rotate(0deg) scale(1)' },
        { offset: 0.88, transform: 'translate(0, 0) scale(1.08, 0.9)' },
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      ],
      { duration: 900, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' },
    )

    // 2. Ao pousar: clarão, raios, estante treme e confete.
    play(flash, [{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], {
      duration: 700,
      delay: 700,
      easing: 'ease-out',
    })
    play(
      raysSvg,
      [
        { transform: 'scale(0.3) rotate(0deg)', opacity: 0 },
        { transform: 'scale(1.1) rotate(40deg)', opacity: 1, offset: 0.6 },
        { transform: 'scale(1) rotate(60deg)', opacity: 0.9 },
      ],
      { duration: 1000, delay: 700, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    )
    play(
      shelf,
      [
        { transform: 'translateY(0)' },
        { transform: 'translateY(5px)', offset: 0.3 },
        { transform: 'translateY(-2px)', offset: 0.65 },
        { transform: 'translateY(0)' },
      ],
      { duration: 320, delay: 720 },
    )
    later(720, () => {
      if ('vibrate' in navigator) navigator.vibrate(20)
    })

    for (const piece of Array.from(burstRef.current?.children ?? [])) {
      const angle = ((-160 + Math.random() * 140) * Math.PI) / 180
      const force = 140 + Math.random() * 130
      const dx = Math.cos(angle) * force
      const dy = Math.sin(angle) * force
      const spin = (Math.random() < 0.5 ? -1 : 1) * (200 + Math.random() * 400)

      play(
        piece,
        [
          { transform: 'translate(0, 0) rotate(0deg) scale(0.3)', opacity: 1 },
          {
            offset: 0.4,
            transform: `translate(${dx}px, ${dy}px) rotate(${spin / 2}deg) scale(1)`,
            opacity: 1,
          },
          {
            transform: `translate(${dx * 1.25}px, ${dy + 220}px) rotate(${spin}deg) scale(0.8)`,
            opacity: 0,
          },
        ],
        {
          duration: 1500 + Math.random() * 500,
          delay: 720 + Math.random() * 90,
          easing: 'cubic-bezier(0.15, 0.6, 0.35, 1)',
        },
      )
    }

    // 3. O gato toma impulso, salta, abre o livro no ar e cai fazendo festa.
    play(
      catButton,
      [
        { transform: 'translateY(0) scale(1)' },
        { offset: 0.12, transform: 'translateY(6px) scale(1.08, 0.86)' },
        { offset: 0.38, transform: 'translateY(-95px) rotate(-8deg) scale(0.96, 1.06)' },
        { offset: 0.55, transform: 'translateY(-95px) rotate(6deg) scale(1)' },
        { offset: 0.72, transform: 'translateY(0) rotate(0deg) scale(1)' },
        { offset: 0.78, transform: 'translateY(0) scale(1.1, 0.86)' },
        { offset: 0.88, transform: 'translateY(-26px) scale(0.97, 1.04)' },
        { offset: 0.95, transform: 'translateY(0) scale(1.04, 0.95)' },
        { transform: 'translateY(0) scale(1)' },
      ],
      { duration: 1500, delay: 650, easing: 'ease-in-out' },
    )
    later(1050, () => cat.classList.add('is-open', 'is-happy', 'is-spark'))
    later(1900, () => cat.classList.remove('is-spark'))
    later(2300, () => cat.classList.add('is-spark'))
    later(2700, () => cat.classList.remove('is-spark'))

    // 4. Título e selo +1.
    play(
      titleBlock,
      [
        { transform: 'scale(0.6)', opacity: 0 },
        { transform: 'scale(1.08)', opacity: 1, offset: 0.65 },
        { transform: 'scale(1)', opacity: 1 },
      ],
      { duration: 550, delay: 1050, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
    )
    play(
      plusOne,
      [
        { transform: 'translateY(-14px) scale(0.7)', opacity: 0 },
        { transform: 'translateY(0) scale(1.1)', opacity: 1, offset: 0.7 },
        { transform: 'translateY(0) scale(1)', opacity: 1 },
      ],
      { duration: 500, delay: 1350, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
    )

    // 5. Depois a tela continua viva: raios girando, gato respirando e
    // corações subindo.
    later(2400, () => {
      play(raysSvg, [{ transform: 'rotate(60deg)' }, { transform: 'rotate(420deg)' }], {
        duration: 30_000,
        iterations: Infinity,
        fill: 'none',
      })
      play(
        catButton,
        [
          { transform: 'translateY(0)' },
          { transform: 'translateY(-5px) scale(1.01, 0.99)' },
          { transform: 'translateY(0)' },
        ],
        { duration: 2200, iterations: Infinity, easing: 'ease-in-out', fill: 'none' },
      )
      Array.from(heartsRef.current?.children ?? []).forEach((heart, index) => {
        const sway = index % 2 ? 1 : -1

        play(
          heart,
          [
            { transform: 'translate(0, 0) scale(0.4)', opacity: 0 },
            {
              offset: 0.2,
              transform: `translate(${-6 * sway}px, -20px) scale(1)`,
              opacity: 1,
            },
            {
              transform: `translate(${10 * sway}px, -90px) scale(0.9)`,
              opacity: 0,
            },
          ],
          {
            duration: 2400,
            delay: index * 800,
            iterations: Infinity,
            easing: 'ease-out',
            fill: 'none',
          },
        )
      })
      cat.classList.remove('is-happy')
    })

    runtime.current.blink = window.setInterval(() => {
      if (cat.classList.contains('is-happy')) return

      cat.classList.add('is-blink')
      later(140, () => cat.classList.remove('is-blink'))
    }, 4200)
  }, [stop])

  useEffect(() => {
    celebrate()

    return stop
  }, [celebrate, stop])

  return (
    <section className="flex h-full flex-col" aria-label="Livro publicado">
      <div className="relative flex h-102.5 flex-none flex-col justify-end overflow-hidden rounded-b-4xl bg-brand-mint px-5">
        <svg
          ref={raysRef}
          className="pointer-events-none absolute top-62.5 left-1/2 -mt-77.5 -ml-77.5 size-155 text-white/70 dark:text-white/8"
          viewBox="-100 -100 200 200"
          aria-hidden="true"
        >
          <g fill="currentColor">
            {rays.map((angle) => (
              <path
                d="M0,0 L-9,-100 L9,-100 Z"
                transform={`rotate(${angle})`}
                key={angle}
              />
            ))}
          </g>
        </svg>
        <div
          ref={flashRef}
          className="celebration-flash pointer-events-none absolute inset-0 opacity-0"
        />

        <div ref={shelfRef} className="relative z-2">
          <div className="relative z-2 flex items-end justify-center gap-1.5">
            <div className="h-30.5 w-5.5 rounded-sm bg-listing-group" />
            <div className="h-24 w-4.5 rounded-sm bg-listing-donation" />
            <img
              ref={newBookRef}
              className="h-38 w-27 origin-bottom rounded-lg border-4 border-white object-cover shadow-xl shadow-shelf-board/25"
              src={photo}
              alt=""
            />
            <button
              ref={catButtonRef}
              className="relative z-1 -mb-3 size-42.5 origin-bottom rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              type="button"
              onClick={celebrate}
              aria-label="Gato leitor comemorando. Toque para ver de novo"
            >
              <ReadingCat ref={catRef} />
            </button>
          </div>
          <div className="relative z-2 -mx-5 h-2 bg-shelf-board" />
          <div className="h-5.5" />
        </div>

        <div
          ref={burstRef}
          className="pointer-events-none absolute top-62.5 left-2/5 z-3"
          aria-hidden="true"
        >
          {confetti.map((className, index) => (
            <span className={className} key={index} />
          ))}
        </div>
        <div
          ref={heartsRef}
          className="pointer-events-none absolute top-30 left-7/10 z-3"
          aria-hidden="true"
        >
          {hearts.map((className) => (
            <Heart
              className={cn('absolute top-0 text-listing-trade opacity-0', className)}
              fill="currentColor"
              strokeWidth={0}
              key={className}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col px-6 pt-6 pb-7">
        <div
          ref={plusOneRef}
          className="flex h-8 items-center gap-2 self-center rounded-full bg-primary px-3.5 text-sm font-semibold text-primary-foreground"
        >
          <span className="flex h-5 items-center rounded-full bg-brand-gold px-1.75 text-xs font-bold text-notification-foreground">
            +1
          </span>
          Sua estante agora tem {pluralize(offeredCount, 'livro', 'livros')}
        </div>
        <div ref={titleRef} className="origin-[50%_60%]">
          <h1 className="mt-4 text-center text-3xl leading-tight font-bold tracking-tight">
            {title} está na sua estante!
          </h1>
          <p className="mt-2.5 text-center text-base leading-normal text-muted-foreground">
            Ele já aparece no Descobrir para leitores perto de você. Avisamos
            quando alguém curtir.
          </p>
        </div>

        <div className="mt-auto flex flex-col gap-3 pt-8">
          <Button
            className="h-13 w-full rounded-xl text-base font-semibold"
            onClick={onSeeShelf}
          >
            Ver minha estante
          </Button>
          <Button
            className="h-13 w-full rounded-xl text-base font-semibold"
            variant="outline"
            onClick={onAddAnother}
          >
            Adicionar outro livro
          </Button>
        </div>
      </div>
    </section>
  )
}
