import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { accounts } from '../../database/schema'

const schema = z.object({
  label: z.string().min(1).optional(),
  type: z.enum(['savings', 'credit_card']).optional(),
  creditLimit: z.number().nullable().optional(),
  active: z.boolean().optional(),
  sortOrder: z.number().optional()
})

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  const [updated] = await db.update(accounts).set(body).where(eq(accounts.id, id)).returning()

  if (!updated) throw createError({ statusCode: 404, statusMessage: 'Not found' })

  return updated
})
