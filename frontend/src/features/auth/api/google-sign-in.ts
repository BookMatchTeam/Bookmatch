import { env } from '@/config/env'

export function startGoogleSignIn(from?: string) {
  const url = new URL('api/auth/google', env.apiUrl)
  if (from?.startsWith('/') && !from.startsWith('//'))
    url.searchParams.set('from', from)
  window.location.assign(url.toString())
}
