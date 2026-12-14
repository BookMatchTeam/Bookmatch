import { z } from 'zod'

import { shareTypes } from '../api/bookshelf.types'

export const bookConditions = ['like-new', 'good', 'worn', 'annotated'] as const

export type BookCondition = (typeof bookConditions)[number]

export const bookConditionLabels: Record<BookCondition, string> = {
  'like-new': 'Como novo',
  good: 'Bem conservado',
  worn: 'Marcas de uso',
  annotated: 'Com anotações',
}

export const loanDurationsDays = [15, 21, 30] as const

export const addBookSchema = z.object({
  title: z.string().trim().min(1, 'Informe o título do livro.'),
  author: z.string().trim().min(1, 'Informe quem escreveu o livro.'),
  condition: z.enum(bookConditions),
  shareTypes: z
    .array(z.enum(shareTypes))
    .min(1, 'Escolha pelo menos um jeito de compartilhar.'),
  loanDays: z.literal(loanDurationsDays),
  placeId: z.string().min(1, 'Escolha onde você pode entregar.'),
})

export type AddBookFormInput = z.input<typeof addBookSchema>
export type AddBookFormValues = z.output<typeof addBookSchema>
