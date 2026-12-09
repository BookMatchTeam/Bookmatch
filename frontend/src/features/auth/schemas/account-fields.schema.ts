import { z } from 'zod'
import { brazilianStates } from '@/shared/constants/brazilian-states'

const validStateCodes = new Set<string>(brazilianStates.map(({ uf }) => uf))

export const accountFieldsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Informe seu nome com pelo menos 2 caracteres.')
    .max(100, 'O nome pode ter no máximo 100 caracteres.'),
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
