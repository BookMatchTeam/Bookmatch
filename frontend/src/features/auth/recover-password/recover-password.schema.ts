import { z } from 'zod'

export const recoverPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Informe seu e-mail.')
    .email('Informe um e-mail válido.'),
})

export type RecoverPasswordFormData = z.output<typeof recoverPasswordSchema>
