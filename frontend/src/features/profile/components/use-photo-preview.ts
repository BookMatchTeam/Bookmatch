import { useEffect, useRef, useState } from 'react'

import { resizePhoto, UnreadablePhotoError } from '@/lib/resize-photo'

/** Lado máximo da foto de perfil enviada à API (foto-perfil RN-19). */
const PROFILE_PHOTO_MAX_SIDE = 1024

interface ChosenPhoto {
  /** Foto reduzida, em JPEG, que vai para a API. */
  file: Blob
  /** Endereço local da prévia (`URL.createObjectURL`). */
  previewUrl: string
}

/**
 * Foto de perfil reduzida no navegador, com prévia local (perfil-sobre RN-18).
 */
export function usePhotoPreview() {
  const [photo, setPhoto] = useState<ChosenPhoto | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [resizing, setResizing] = useState(false)
  // Só a escolha mais recente vale, se a pessoa trocar antes de terminar.
  const lastChoice = useRef(0)

  // Descarta uma redução que termine depois de fechar a tela.
  useEffect(
    () => () => {
      lastChoice.current += 1
    },
    [],
  )

  // Libera a prévia anterior ao trocar a foto e ao fechar o pop-up.
  useEffect(() => {
    if (!photo) return

    return () => URL.revokeObjectURL(photo.previewUrl)
  }, [photo])

  async function choose(file: File | undefined) {
    if (!file) return

    const choice = ++lastChoice.current
    setError(null)
    setResizing(true)

    try {
      const resized = await resizePhoto(file, {
        maxSide: PROFILE_PHOTO_MAX_SIDE,
      })
      if (choice !== lastChoice.current) return
      setPhoto({ file: resized, previewUrl: URL.createObjectURL(resized) })
    } catch (cause) {
      if (choice !== lastChoice.current) return
      // Uma foto que o navegador não lê não troca a prévia (RN-20).
      setError(
        cause instanceof UnreadablePhotoError
          ? cause.message
          : new UnreadablePhotoError().message,
      )
    } finally {
      if (choice === lastChoice.current) setResizing(false)
    }
  }

  return {
    file: photo?.file ?? null,
    previewUrl: photo?.previewUrl ?? null,
    error,
    resizing,
    choose,
  }
}
