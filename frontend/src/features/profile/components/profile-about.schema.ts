import { z } from 'zod'

export const profileAboutSchema = z.object({
  bio: z
    .string()
    .trim()
    .refine((value) => [...value].length <= 300, 'Escreva até 300 caracteres.'),
  genreIds: z
    .array(z.string())
    .max(5, 'Escolha até 5 gêneros.')
    .refine(
      (ids) => new Set(ids).size === ids.length,
      'Escolha cada gênero uma vez.',
    ),
})

export type ProfileAboutInput = z.input<typeof profileAboutSchema>

export type ProfileAboutData = z.output<typeof profileAboutSchema>
