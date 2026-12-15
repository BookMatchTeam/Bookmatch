import { z } from 'zod'

export const messageMaxLength = 1000

export const sendMessageSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Escreva uma mensagem.')
    .refine(
      (value) => [...value].length <= messageMaxLength,
      `Use no máximo ${messageMaxLength} caracteres.`,
    ),
})

export type SendMessageFormInput = z.input<typeof sendMessageSchema>
export type SendMessageFormData = z.output<typeof sendMessageSchema>
