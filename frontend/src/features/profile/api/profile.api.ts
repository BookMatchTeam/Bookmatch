import { mockProfile } from './profile.mock-data'
import type { MyProfile } from './profile.types'

/**
 * Busca o perfil da pessoa logada.
 *
 * TODO: trocar pela API quando a spec de perfil existir. Por enquanto são
 * dados de exemplo.
 */
export async function getMyProfile(): Promise<MyProfile> {
  return structuredClone(mockProfile)
}
