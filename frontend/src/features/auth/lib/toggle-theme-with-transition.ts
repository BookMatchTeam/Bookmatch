import type { MouseEvent } from 'react'
import { flushSync } from 'react-dom'

/**
 * Troca o tema espalhando o novo tema num círculo que sai do botão.
 *
 * Sem View Transitions no navegador, ou com "reduzir movimento" ligado, o
 * tema troca na hora.
 */
export function toggleThemeWithTransition(
  event: MouseEvent<HTMLButtonElement>,
  toggleTheme: () => void,
) {
  const reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches

  if (!('startViewTransition' in document) || reduceMotion) {
    toggleTheme()
    return
  }

  const rect = event.currentTarget.getBoundingClientRect()
  // Pelo teclado não há ponteiro: o círculo sai do centro do botão.
  const x = event.clientX || rect.left + rect.width / 2
  const y = event.clientY || rect.top + rect.height / 2
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  )

  // flushSync aplica a classe do tema novo dentro do callback; sem ele o
  // navegador fotografa a tela antiga duas vezes.
  const transition = document.startViewTransition(() => {
    flushSync(() => toggleTheme())
  })

  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 650,
          easing: 'cubic-bezier(.4,0,.2,1)',
          pseudoElement: '::view-transition-new(root)',
        },
      )
    })
    .catch(() => {
      // Transição pulada pelo navegador: o tema já foi trocado.
    })
}
