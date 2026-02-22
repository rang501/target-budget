import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { spendingCategoryGroups } from '../../database/schema'

const schema = z.object({
  label: z.string().min(1).optional(),
  icon: z.string().min(1).optional(),
  sortOrder: z.number().optional()
})

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  const [updated] = await db.update(spendingCategoryGroups).set(body).where(eq(spendingCategoryGroups.id, id)).returning()

  if (!updated) throw createError({ statusCode: 404, statusMessage: 'Not found' })

  return updated
})
