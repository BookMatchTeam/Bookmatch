import { authInputVariants } from '@/features/auth/components/auth-input-variants'

// Classes dos FormField nas telas com AuthPageShell.
export const authFieldLabelClassName =
  'text-sm leading-normal font-medium text-auth-label'
export const authFieldErrorClassName = 'text-xs text-auth-danger'
export const authFieldClassName = authInputVariants({ size: 'comfortable' })
