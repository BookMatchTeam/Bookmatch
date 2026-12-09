import { useEffect, useState } from 'react'

export const RESEND_COOLDOWN_SECONDS = 60

/**
 * Contagem regressiva que libera um reenvio (link ou código).
 * `startRunning` começa a contagem já no carregamento.
 */
export function useResendCountdown(startRunning = false) {
  const [secondsRemaining, setSecondsRemaining] = useState(
    startRunning ? RESEND_COOLDOWN_SECONDS : 0,
  )

  useEffect(() => {
    if (secondsRemaining <= 0) return

    const timeoutId = window.setTimeout(() => {
      setSecondsRemaining((current) => Math.max(0, current - 1))
    }, 1000)

    return () => window.clearTimeout(timeoutId)
  }, [secondsRemaining])

  return {
    secondsRemaining,
    start: () => setSecondsRemaining(RESEND_COOLDOWN_SECONDS),
  }
}

/** 59 → "0:59" */
export function formatCountdown(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}
