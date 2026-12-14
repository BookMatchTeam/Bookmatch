import type { ComponentType } from 'react'
import type { UIMatch } from 'react-router'

/** Dados extras que uma rota autenticada passa ao layout. */
export interface AuthenticatedRouteHandle {
  /** Botões da página mostrados no cabeçalho, antes do tema e da conta. */
  headerActions?: ComponentType
  /** A página ocupa a altura toda, sem o espaçamento padrão. */
  fullHeight?: boolean
  /**
   * A página ocupa a tela toda, sem cabeçalho nem navegação. Usado em fluxos
   * que têm a própria saída, como o cadastro de um livro.
   */
  immersive?: boolean
}

export function findRouteHandle(matches: UIMatch[]) {
  const match = matches.findLast((routeMatch) => routeMatch.handle)

  return (match?.handle ?? {}) as AuthenticatedRouteHandle
}
