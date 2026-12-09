import type { SessionUser } from '@/features/auth/api/session.types'

export interface SignInRequest {
  email: string
  password: string
}

export type SignInResponse = SessionUser
