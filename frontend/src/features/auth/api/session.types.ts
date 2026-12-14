import type { City } from './locations.types'

export interface SessionUser {
  id: string
  name: string
  email: string
  /** Município do IBGE onde a pessoa mora. */
  city: City
}
