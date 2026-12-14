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
