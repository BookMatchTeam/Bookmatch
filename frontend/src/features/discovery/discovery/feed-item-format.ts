import type { CardSurface, ShareType } from './discovery.types'

export const shareTypeLabels: Record<ShareType, string> = {
  loan: 'Empréstimo',
  trade: 'Troca',
  donation: 'Doação',
}

export const shareTypeDotClassNames: Record<ShareType, string> = {
  loan: 'bg-listing-loan',
  trade: 'bg-listing-trade',
  donation: 'bg-listing-donation',
}

export const surfaceClassNames: Record<CardSurface, string> = {
  mint: 'bg-brand-mint',
  cream: 'bg-brand-cream',
}

export function getFirstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name
}
