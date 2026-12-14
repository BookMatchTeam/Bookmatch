import { ArrowLeft, ArrowRight } from 'lucide-react'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import type { FeedBook } from '../discovery.types'
import { FeedCard } from './feed-card'
import { FeedCardSkeleton } from './feed-card-skeleton'
import { FeedEmptyState, type FeedEndReason } from './feed-empty-state'
import { MatchDialog } from './match-dialog'

/** Distância horizontal, em px, que decide entre curtir/pular e voltar. */
const SWIPE_THRESHOLD_PX = 100
/** Movimento mínimo para um toque virar arraste. */
const DRAG_START_PX = 6
const FLING_DISTANCE_PX = 520
const FLING_DURATION_MS = 300
const DOUBLE_TAP_MS = 320
const PHOTO_TAP_DELAY_MS = 300
const UNDO_TIMEOUT_MS = 5000
/** Quantos cards depois do atual disparam o pedido da próxima página. */
const LOAD_MORE_REMAINING = 3
const SWIPE_TRANSITION = `transform ${FLING_DURATION_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1)`

/**
 * Demonstração inicial: o card inclina para curtir, depois para pular, e
 * volta ao centro, mostrando os selos "Curti" e "Pular".
 */
const INTRO_STEP_MS = 520
const INTRO_TRANSITION = `transform ${INTRO_STEP_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`
const introSteps = [
  { atMs: 700, dx: 110, dy: -6 },
  { atMs: 1500, dx: -110, dy: 4 },
  { atMs: 2300, dx: 0, dy: 0 },
] as const

const cardFrameClassName = 'absolute inset-x-4 top-0 bottom-3.5 origin-bottom'

type Direction = 1 | -1

interface DragState {
  startX: number
  startY: number
  moved: boolean
  /** Metade do card tocada: 1 à direita, -1 à esquerda. */
  side: Direction
  onPhoto: boolean
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

/** setTimeout que é cancelado sozinho quando o componente sai da tela. */
function useTimers() {
  const idsRef = useRef(new Set<number>())

  useEffect(() => {
    const ids = idsRef.current

    return () => {
      ids.forEach((id) => window.clearTimeout(id))
      ids.clear()
    }
  }, [])

  return useMemo(
    () => ({
      set(callback: () => void, ms: number) {
        const id = window.setTimeout(() => {
          idsRef.current.delete(id)
          callback()
        }, ms)

        idsRef.current.add(id)

        return id
      },
      clear(id: number | undefined) {
        if (id === undefined) return

        window.clearTimeout(id)
        idsRef.current.delete(id)
      },
    }),
    [],
  )
}

interface SwipeDeckProps {
  items: FeedBook[]
  /** Cidade do usuário da sessão, mostrada nos cards e no fim do feed. */
  cityName: string
  /** Toca a demonstração de curtir e pular ao montar. */
  playIntro: boolean
  onIntroEnd: () => void
  /** Ainda há páginas para pedir. */
  hasMore: boolean
  loadingMore: boolean
  /** O pedido da página seguinte falhou. */
  loadMoreFailed: boolean
  /** Chamado quando faltam poucos cards para o fim do que foi carregado. */
  onNearEnd: () => void
  /** Pede de novo a página que falhou. */
  onRetryLoadMore: () => void
  onStartChat: (item: FeedBook) => void
  onLike: (item: FeedBook) => void
}

export function SwipeDeck({
  items,
  cityName,
  playIntro,
  onIntroEnd,
  hasMore,
  loadingMore,
  loadMoreFailed,
  onNearEnd,
  onRetryLoadMore,
  onStartChat,
  onLike,
}: SwipeDeckProps) {
  const [index, setIndex] = useState(0)
  const [photoIndex, setPhotoIndex] = useState(0)
  const [savedIds, setSavedIds] = useState<ReadonlySet<string>>(new Set())
  const [skipped, setSkipped] = useState<{
    index: number
    title: string
  } | null>(null)
  const [matchItem, setMatchItem] = useState<FeedBook | null>(null)

  const currentRef = useRef<HTMLDivElement>(null)
  const nextRef = useRef<HTMLDivElement>(null)
  const offsetRef = useRef({ dx: 0, dy: 0 })
  const busyRef = useRef(false)
  const dragRef = useRef<DragState | null>(null)
  const lastTapRef = useRef(0)
  const tapTimerRef = useRef<number>(undefined)
  const undoTimerRef = useRef<number>(undefined)
  const introTimerIdsRef = useRef<number[]>([])
  const introPlayingRef = useRef(false)
  const enterFromLeftRef = useRef(false)
  const refocusRef = useRef(false)
  const timers = useTimers()

  const current = items.at(index)
  const next = items.at(index + 1)

  /**
   * Move o card do topo e ajusta o de baixo direto no DOM, sem render a cada
   * movimento do dedo. O card de baixo cresce conforme o de cima sai.
   */
  const paint = useCallback((dx: number, dy: number, transition = 'none') => {
    offsetRef.current = { dx, dy }

    const currentCard = currentRef.current
    const nextCard = nextRef.current
    const progress = clamp(Math.abs(dx) / 200, 0, 1)

    if (currentCard) {
      currentCard.style.transition = transition
      currentCard.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx * 0.05}deg)`
      currentCard.style.setProperty(
        '--like-opacity',
        String(clamp(dx / 100, 0, 1)),
      )
      currentCard.style.setProperty(
        '--pass-opacity',
        String(clamp(-dx / 100, 0, 1)),
      )
    }

    if (nextCard) {
      nextCard.style.transition = transition
      nextCard.style.transform = `translateY(${(1 - progress) * 14}px) scale(${0.95 + 0.05 * progress})`
    }
  }, [])

  // A cada troca de card, posiciona o novo topo. Ao desfazer, o card pulado
  // volta deslizando da esquerda.
  useLayoutEffect(() => {
    // Quem curtiu ou pulou pelo teclado continua com o foco no novo card.
    if (refocusRef.current) {
      refocusRef.current = false
      currentRef.current?.focus({ preventScroll: true })
    }

    if (enterFromLeftRef.current) {
      enterFromLeftRef.current = false
      paint(-FLING_DISTANCE_PX, 0)
      currentRef.current?.getBoundingClientRect()
      paint(0, 0, SWIPE_TRANSITION)
      return
    }

    paint(0, 0)
  }, [index, paint])

  // Pede a próxima página quando restam poucos cards depois do atual.
  useEffect(() => {
    if (items.length - index - 1 <= LOAD_MORE_REMAINING) onNearEnd()
  }, [index, items.length, onNearEnd])

  const stopIntro = useCallback(() => {
    if (!introPlayingRef.current) return

    introPlayingRef.current = false
    introTimerIdsRef.current.forEach((id) => timers.clear(id))
    onIntroEnd()
  }, [onIntroEnd, timers])

  useEffect(() => {
    if (!playIntro || items.length === 0) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onIntroEnd()
      return
    }

    introPlayingRef.current = true

    const ids = introSteps.map((step) =>
      timers.set(() => paint(step.dx, step.dy, INTRO_TRANSITION), step.atMs),
    )
    const lastStep = introSteps[introSteps.length - 1]

    ids.push(
      timers.set(() => {
        introPlayingRef.current = false
        onIntroEnd()
      }, lastStep.atMs + INTRO_STEP_MS),
    )
    introTimerIdsRef.current = ids

    return () => {
      introPlayingRef.current = false
      ids.forEach((id) => timers.clear(id))
    }
  }, [items.length, onIntroEnd, paint, playIntro, timers])

  const fling = useCallback(
    (direction: Direction) => {
      const item = items.at(index)

      if (busyRef.current || !item) return

      stopIntro()
      timers.clear(tapTimerRef.current)
      busyRef.current = true
      refocusRef.current = document.activeElement === currentRef.current
      paint(
        direction * FLING_DISTANCE_PX,
        offsetRef.current.dy,
        SWIPE_TRANSITION,
      )

      timers.set(() => {
        busyRef.current = false
        timers.clear(undoTimerRef.current)

        if (direction < 0) {
          setSkipped({ index, title: item.title })
          undoTimerRef.current = timers.set(
            () => setSkipped(null),
            UNDO_TIMEOUT_MS,
          )
        } else {
          setSkipped(null)

          onLike(item)
          if (!item.shareTypes.includes('loan') && item.mutualLike)
            setMatchItem(item)
        }

        setIndex(index + 1)
        setPhotoIndex(0)
      }, FLING_DURATION_MS)
    },
    [index, items, onLike, paint, stopIntro, timers],
  )

  function undoSkip() {
    if (!skipped || busyRef.current) return

    timers.clear(undoTimerRef.current)
    enterFromLeftRef.current = true
    setIndex(skipped.index)
    setPhotoIndex(0)
    setSkipped(null)
  }

  function restart() {
    timers.clear(undoTimerRef.current)
    setIndex(0)
    setPhotoIndex(0)
    setSkipped(null)
  }

  function toggleSaved(id: string) {
    setSavedIds((currentIds) => {
      const nextIds = new Set(currentIds)

      if (nextIds.has(id)) nextIds.delete(id)
      else nextIds.add(id)

      return nextIds
    })
  }

  /** Toque simples troca a foto; dois toques seguidos curtem. */
  function handleTap(drag: DragState) {
    const now = Date.now()

    timers.clear(tapTimerRef.current)

    if (now - lastTapRef.current < DOUBLE_TAP_MS) {
      lastTapRef.current = 0
      fling(1)
      return
    }

    lastTapRef.current = now

    if (!drag.onPhoto || !current) return

    const photoCount = current.photos.length

    tapTimerRef.current = timers.set(() => {
      if (busyRef.current) return

      setPhotoIndex((value) => clamp(value + drag.side, 0, photoCount - 1))
    }, PHOTO_TAP_DELAY_MS)
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (busyRef.current || !event.isPrimary) return

    stopIntro()

    const rect = event.currentTarget.getBoundingClientRect()

    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      side: event.clientX - rect.left > rect.width / 2 ? 1 : -1,
      onPhoto: event.clientY - rect.top < (rect.height * 2) / 3,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current

    if (!drag) return

    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY

    if (
      !drag.moved &&
      Math.abs(dx) <= DRAG_START_PX &&
      Math.abs(dy) <= DRAG_START_PX
    ) {
      return
    }

    drag.moved = true
    paint(dx, dy * 0.2)
  }

  function handlePointerUp() {
    const drag = dragRef.current

    if (!drag) return

    dragRef.current = null

    if (!drag.moved) {
      handleTap(drag)
      return
    }

    const { dx } = offsetRef.current

    if (dx > SWIPE_THRESHOLD_PX) fling(1)
    else if (dx < -SWIPE_THRESHOLD_PX) fling(-1)
    else paint(0, 0, SWIPE_TRANSITION)
  }

  function handlePointerCancel() {
    const drag = dragRef.current

    dragRef.current = null

    if (drag?.moved) paint(0, 0, SWIPE_TRANSITION)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return

    if (event.key === 'ArrowRight') {
      event.preventDefault()
      fling(1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      fling(-1)
    }
  }

  // Uma lista só, com chave por item: o card de baixo vira o do topo sem
  // remontar, e a animação continua de onde parou.
  const stack = [
    next ? { item: next, role: 'next' as const } : null,
    current ? { item: current, role: 'current' as const } : null,
  ].filter((card) => card !== null)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative max-h-150 min-h-0 flex-1">
        {stack.map(({ item, role }) =>
          role === 'current' ? (
            <div
              className={cn(
                cardFrameClassName,
                'z-2 cursor-grab touch-none rounded-3xl select-none active:cursor-grabbing focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
              )}
              ref={currentRef}
              key={item.id}
              tabIndex={0}
              role="group"
              aria-roledescription="card"
              aria-label={`${item.title}, ${item.author}. Seta para a direita curte, seta para a esquerda pula.`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
              onKeyDown={handleKeyDown}
            >
              <FeedCard
                item={item}
                cityName={cityName}
                photoIndex={photoIndex}
                saved={savedIds.has(item.id)}
                onToggleSaved={() => toggleSaved(item.id)}
              />
            </div>
          ) : (
            <div
              className={cn(cardFrameClassName, 'z-1')}
              ref={nextRef}
              key={item.id}
              aria-hidden="true"
              inert
            >
              <FeedCard
                item={item}
                cityName={cityName}
                photoIndex={0}
                saved={savedIds.has(item.id)}
                onToggleSaved={() => toggleSaved(item.id)}
              />
            </div>
          ),
        )}

        {current ? null : hasMore && !loadMoreFailed ? (
          <FeedCardSkeleton />
        ) : (
          <FeedEmptyState
            reason={endReason(items.length, loadMoreFailed)}
            cityName={cityName}
            onRestart={restart}
            onRetry={onRetryLoadMore}
            retrying={loadingMore}
          />
        )}
      </div>

      <div className="mt-1.5 flex h-12 flex-none items-center justify-center px-4">
        {skipped ? (
          <div
            className="flex h-11 w-full items-center gap-2 rounded-xl bg-primary pr-1.5 pl-4 text-primary-foreground animate-in fade-in-0 slide-in-from-bottom-2"
            role="status"
          >
            <span className="min-w-0 flex-1 truncate text-sm">
              Você pulou {skipped.title}
            </span>
            <Button
              className="h-9 px-3 text-sm font-semibold text-brand-sky hover:bg-primary-foreground/10 hover:text-brand-sky dark:hover:bg-primary-foreground/10"
              variant="ghost"
              onClick={undoSkip}
            >
              Desfazer
            </Button>
          </div>
        ) : current ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Button
              className="h-9 gap-1.5 px-2 text-sm text-muted-foreground"
              variant="ghost"
              onClick={() => fling(-1)}
            >
              <ArrowLeft strokeWidth={2.2} />
              Pular
            </Button>
            <span>arraste o card</span>
            <Button
              className="h-9 gap-1.5 px-2 text-sm font-semibold text-like hover:text-like"
              variant="ghost"
              onClick={() => fling(1)}
            >
              Curtir
              <ArrowRight strokeWidth={2.2} />
            </Button>
          </div>
        ) : null}
      </div>

      <MatchDialog
        item={matchItem}
        onClose={() => setMatchItem(null)}
        onStartChat={(item) => {
          setMatchItem(null)
          onStartChat(item)
        }}
      />
    </div>
  )
}

function endReason(
  loadedCount: number,
  loadMoreFailed: boolean,
): FeedEndReason {
  if (loadMoreFailed) return 'load-failed'

  return loadedCount === 0 ? 'empty' : 'seen-all'
}
