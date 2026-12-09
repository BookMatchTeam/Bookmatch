import { z } from 'zod'

export const signInSchema = z.object({
  identity: z.string().trim().min(1, 'Informe seu e-mail ou usuário.'),
  password: z.string().min(1, 'Informe sua senha.'),
})

export type SignInFormInput = z.input<typeof signInSchema>
export type SignInFormData = z.output<typeof signInSchema>
