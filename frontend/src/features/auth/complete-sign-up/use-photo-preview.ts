import { useEffect, useState } from 'react'

/**
 * Prévia da foto de perfil escolhida. Por enquanto a foto não é enviada: a
 * API de foto de perfil ainda não existe e terá spec própria.
 */
export function usePhotoPreview() {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  // Libera a prévia anterior ao trocar a foto e ao fechar o pop-up.
  useEffect(() => {
    if (!previewUrl) return

    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  return {
    previewUrl,
    choose: (file: File | undefined) => {
      if (file?.type.startsWith('image/')) {
        setPreviewUrl(URL.createObjectURL(file))
      }
    },
  }
}
