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
  title: z
    .string()
    .trim()
    .min(1, 'Informe o título do livro.')
    .max(200, 'O título pode ter até 200 caracteres.'),
  author: z
    .string()
    .trim()
    .min(1, 'Informe quem escreveu o livro.')
    .max(150, 'O autor pode ter até 150 caracteres.'),
  condition: z.enum(bookConditions),
  shareTypes: z
    .array(z.enum(shareTypes))
    .min(1, 'Escolha pelo menos um jeito de compartilhar.'),
  /** Só é enviado quando o livro aceita empréstimo (RN-04). */
  loanDays: z.literal(loanDurationsDays),
})

export type AddBookFormInput = z.input<typeof addBookSchema>
export type AddBookFormValues = z.output<typeof addBookSchema>
