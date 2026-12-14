import { z } from 'zod'

const chooseCityMessage = 'Escolha uma cidade da lista.'

export const accountFieldsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Informe seu nome com pelo menos 2 caracteres.')
    .max(100, 'O nome pode ter no máximo 100 caracteres.'),
  // A UF só filtra a busca de cidades; não é enviada (RN-25).
  state: z.string().min(1, 'Selecione um estado.'),
  // Só uma cidade escolhida na lista é aceita; o texto digitado não conta.
  city: z
    .object({ value: z.string(), label: z.string() }, chooseCityMessage)
    .nullable()
    .refine((city) => city !== null, chooseCityMessage)
    .transform((city) => Number(city?.value)),
  acceptedTerms: z
    .boolean()
    .refine((accepted) => accepted, 'Você precisa aceitar os termos.')
    .transform(() => true as const),
})
