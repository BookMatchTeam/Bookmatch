import type { City } from './locations.types'

export interface SessionUser {
  profilePromptPending: boolean
  id: string
  name: string
  email: string
  /** Município do IBGE onde a pessoa mora. */
  city: City
  /**
   * Endereço da foto de perfil, relativo à raiz da API, ou `null` sem foto.
   */
  photoUrl: string | null
}
