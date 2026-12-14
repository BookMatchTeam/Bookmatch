import { mockBookshelf } from './bookshelf.mock-data'
import type { Bookshelf } from './bookshelf.types'

/** Atraso simulado, para as telas mostrarem o estado de carregamento. */
const MOCK_LATENCY_MS = 700

export function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(resolve, ms)

    signal?.addEventListener('abort', () => {
      clearTimeout(timeout)
      reject(signal.reason)
    })
  })
}

/**
 * Busca a estante do usuário.
 *
 * TODO: trocar pelo `apiClient` quando o backend expuser a rota da estante.
 * Por enquanto devolve dados de exemplo.
 */
export async function getBookshelf(signal?: AbortSignal): Promise<Bookshelf> {
  await wait(MOCK_LATENCY_MS, signal)

  return structuredClone(mockBookshelf)
}
