import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { fundSources } from '../../database/schema'

const schema = z.object({
  label: z.string().min(1).optional(),
  active: z.boolean().optional(),
  sortOrder: z.number().optional()
})

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  const [updated] = await db.update(fundSources).set(body).where(eq(fundSources.id, id)).returning()

  if (!updated) throw createError({ statusCode: 404, statusMessage: 'Not found' })

  return updated
})
