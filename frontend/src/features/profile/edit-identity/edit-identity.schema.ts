import { z } from 'zod'

import { accountFieldsSchema } from '@/features/auth'

export const editIdentitySchema = z.object({
  name: accountFieldsSchema.shape.name,
})
