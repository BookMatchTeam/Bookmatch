import { apiClient } from '@/services/api'

/** Exclui de forma permanente a conta da sessão (spec `excluir-conta`). */
export function deleteAccount() {
  return apiClient.delete<void>('api/me')
}
