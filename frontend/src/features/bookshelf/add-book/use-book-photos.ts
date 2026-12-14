import { useCallback, useEffect, useRef, useState } from 'react'

import { photoSlots, type BookPhotos, type PhotoSlot } from './add-book.types'

/**
 * Fotos dos três espaços, Capa, Páginas e Detalhe (RN-22, RN-23). O espaço
 * da vez é o que a pessoa tocou para refazer ou, sem isso, o primeiro vazio.
 * Os endereços locais das miniaturas são liberados quando a foto é trocada
 * ou a tela é fechada (RN-25).
 */
export function useBookPhotos() {
  const [photos, setPhotos] = useState<BookPhotos>({})
  const [selected, setSelected] = useState<PhotoSlot | null>(null)
  const urls = useRef(new Set<string>())

  useEffect(() => {
    const current = urls.current

    return () => {
      for (const url of current) URL.revokeObjectURL(url)
      current.clear()
    }
  }, [])

  const activeSlot: PhotoSlot | null =
    selected ?? photoSlots.find((slot) => !photos[slot]) ?? null

  const put = useCallback(
    (blob: Blob) => {
      if (!activeSlot) return

      const url = URL.createObjectURL(blob)

      urls.current.add(url)
      setPhotos((current) => {
        const previous = current[activeSlot]

        if (previous) {
          URL.revokeObjectURL(previous.url)
          urls.current.delete(previous.url)
        }

        return { ...current, [activeSlot]: { blob, url } }
      })
      setSelected(null)
    },
    [activeSlot],
  )

  /** Torna um espaço preenchido o espaço da vez, para refazer a foto. */
  const select = useCallback(
    (slot: PhotoSlot) => {
      if (photos[slot]) setSelected(slot)
    },
    [photos],
  )

  const reset = useCallback(() => {
    for (const url of urls.current) URL.revokeObjectURL(url)
    urls.current.clear()
    setPhotos({})
    setSelected(null)
  }, [])

  return { photos, activeSlot, put, select, reset }
}
