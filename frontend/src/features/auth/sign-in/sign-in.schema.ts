import { z } from 'zod'

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Informe seu e-mail.')
    .email('Informe um e-mail válido.')
    .transform((email) => email.toLowerCase()),
  // As regras de formato da senha valem só no cadastro (RN-02 do login).
  password: z.string().min(1, 'Informe sua senha.'),
})

export type SignInFormInput = z.input<typeof signInSchema>
export type SignInFormData = z.output<typeof signInSchema>
