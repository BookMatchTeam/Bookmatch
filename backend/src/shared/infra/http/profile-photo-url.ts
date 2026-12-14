import { API_PREFIX } from '../../../configure-app.js';

/**
 * Endereço da rota de foto de perfil do `profiles`, relativo à raiz da API
 * (spec `foto-perfil` RN-15). Fica em `shared` porque o `auth` também o
 * devolve, nos dados da sessão.
 */
export function profilePhotoUrl(userId: string, photoId: string): string {
  return `/${API_PREFIX}/users/${userId}/profile-photo/${photoId}`;
}
