import { useEffect, useState } from 'react'

/** O valor só muda depois de `delayMs` sem novas mudanças. */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebounced(value), delayMs)

    return () => window.clearTimeout(timeoutId)
  }, [value, delayMs])

  return debounced
}
