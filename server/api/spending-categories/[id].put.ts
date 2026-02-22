import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { spendingCategories } from '../../database/schema'

const schema = z.object({
  label: z.string().min(1).optional(),
  active: z.boolean().optional(),
  sortOrder: z.number().optional(),
  groupId: z.number().nullable().optional()
})

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  const [updated] = await db.update(spendingCategories).set(body).where(eq(spendingCategories.id, id)).returning()

  if (!updated) throw createError({ statusCode: 404, statusMessage: 'Not found' })

  return updated
})
