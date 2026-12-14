import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * - `requesting`: o navegador está pedindo a permissão;
 * - `live`: o visor mostra a câmera;
 * - `denied`: a pessoa recusou ou bloqueou a câmera;
 * - `not-found`: o aparelho não tem câmera;
 * - `busy`: outro app está usando a câmera, ou ela parou;
 * - `unsupported`: o navegador não oferece câmera na página (por exemplo,
 *   fora de HTTPS).
 */
export type CameraStatus =
  | 'requesting'
  | 'live'
  | 'denied'
  | 'not-found'
  | 'busy'
  | 'unsupported'

const constraints: MediaStreamConstraints = {
  audio: false,
  video: {
    // A lente traseira, quando existe.
    facingMode: { ideal: 'environment' },
    width: { ideal: 2048 },
    height: { ideal: 2048 },
  },
}

function isSupported() {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices?.getUserMedia === 'function'
  )
}

function toStatus(error: unknown): CameraStatus {
  const name = error instanceof DOMException ? error.name : ''

  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    return 'not-found'
  }

  return 'busy'
}

function stop(stream: MediaStream) {
  for (const track of stream.getTracks()) track.stop()
}

/**
 * Visor da câmera dentro do app (RN-24). Ao montar, pede a permissão ao
 * navegador e liga a câmera traseira. Ao desmontar, desliga a câmera.
 */
export function useCameraStream() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [status, setStatus] = useState<CameraStatus>(() =>
    isSupported() ? 'requesting' : 'unsupported',
  )
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!isSupported()) return

    let stream: MediaStream | null = null
    let cancelled = false
    const video = videoRef.current

    navigator.mediaDevices
      .getUserMedia(constraints)
      .then((started) => {
        if (cancelled) {
          stop(started)
          return
        }

        stream = started

        for (const track of started.getVideoTracks()) {
          track.addEventListener('ended', () => setStatus('busy'))
        }

        if (video) {
          video.srcObject = started
          void video.play().catch(() => undefined)
        }

        setStatus('live')
      })
      .catch((error: unknown) => {
        if (!cancelled) setStatus(toStatus(error))
      })

    return () => {
      cancelled = true
      if (stream) stop(stream)
      if (video) video.srcObject = null
    }
  }, [attempt])

  /** Pede a câmera de novo, por exemplo depois de liberar a permissão. */
  const retry = useCallback(() => {
    if (!isSupported()) return

    setStatus('requesting')
    setAttempt((current) => current + 1)
  }, [])

  return { videoRef, status, retry }
}
