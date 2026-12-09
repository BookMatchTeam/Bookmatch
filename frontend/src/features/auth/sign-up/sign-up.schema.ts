import { z } from 'zod'

import { brazilianStates } from '@/shared/constants/brazilian-states'

const validStateCodes = new Set<string>(
  brazilianStates.map(({ uf }) => uf),
)

const PASSWORD_MIN_LENGTH = 8
const UPPERCASE = /\p{Lu}/u
const DIGIT = /\d/
// Mesma regra do backend (RN-03): não é letra, número nem espaço.
const SPECIAL_CHARACTER = /[^\p{L}\p{N}\s]/u

/** Requisitos da senha, na ordem da lista exibida abaixo do campo. */
export const passwordRequirements = [
  {
    label: '8 ou mais caracteres',
    isMet: (password: string) => password.length >= PASSWORD_MIN_LENGTH,
  },
  {
    label: 'Uma letra maiúscula',
    isMet: (password: string) => UPPERCASE.test(password),
  },
  { label: 'Um número', isMet: (password: string) => DIGIT.test(password) },
  {
    label: 'Um caractere especial',
    isMet: (password: string) => SPECIAL_CHARACTER.test(password),
  },
] as const

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Informe seu nome com pelo menos 2 caracteres.')
    .max(100, 'O nome pode ter no máximo 100 caracteres.'),
  email: z
    .string()
    .trim()
    .min(1, 'Informe seu e-mail.')
    .max(254, 'O e-mail pode ter no máximo 254 caracteres.')
    .email('Informe um e-mail válido.')
    .transform((email) => email.toLowerCase()),
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, 'A senha precisa ter pelo menos 8 caracteres.')
    .max(128, 'A senha pode ter no máximo 128 caracteres.')
    .regex(UPPERCASE, 'A senha precisa ter pelo menos uma letra maiúscula.')
    .regex(DIGIT, 'A senha precisa ter pelo menos um número.')
    .regex(SPECIAL_CHARACTER, 'A senha precisa ter pelo menos um caractere especial.'),
  city: z
    .string()
    .trim()
    .min(2, 'Informe uma cidade com pelo menos 2 caracteres.')
    .max(100, 'A cidade pode ter no máximo 100 caracteres.'),
  state: z
    .string()
    .trim()
    .transform((state) => state.toUpperCase())
    .refine((state) => validStateCodes.has(state), 'Selecione um estado.'),
  acceptedTerms: z
    .boolean()
    .refine((accepted) => accepted, 'Você precisa aceitar os termos.')
    .transform(() => true as const),
})

export type SignUpFormInput = z.input<typeof signUpSchema>
export type SignUpFormData = z.output<typeof signUpSchema>
