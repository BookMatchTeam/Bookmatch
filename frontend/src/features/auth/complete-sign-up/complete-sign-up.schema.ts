import { z } from 'zod'
import { accountFieldsSchema } from '@/features/auth/schemas/account-fields.schema'

export const completeSignUpSchema = accountFieldsSchema
export type CompleteSignUpInput = z.input<typeof completeSignUpSchema>
export type CompleteSignUpData = z.output<typeof completeSignUpSchema>
