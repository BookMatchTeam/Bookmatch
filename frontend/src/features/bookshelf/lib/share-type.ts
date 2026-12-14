import type { ShareType } from '../api/bookshelf.types'

export const shareTypeLabels: Record<ShareType, string> = {
  loan: 'Empréstimo',
  trade: 'Troca',
  donation: 'Doação',
}

/** Cor do ponto que identifica o tipo, a mesma dos cards do Descobrir. */
export const shareTypeDotClassNames: Record<ShareType, string> = {
  loan: 'bg-listing-loan',
  trade: 'bg-listing-trade',
  donation: 'bg-listing-donation',
}

/**
 * Texto do selo das formas de compartilhamento. Com as três, os nomes não
 * cabem no card da estante: o selo diz "Todas as formas" e os pontos
 * coloridos mostram quais são.
 */
export function describeShareTypes(types: readonly ShareType[]) {
  if (types.length === Object.keys(shareTypeLabels).length) {
    return 'Todas as formas'
  }

  return types.map((type) => shareTypeLabels[type]).join(' · ')
}
