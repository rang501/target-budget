import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { goals } from '../../database/schema'

const schema = z.object({
  items: z.array(z.object({
    id: z.number(),
    parentId: z.number().nullable(),
    sortOrder: z.number()
  }))
})

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  for (const item of body.items) {
    await db.update(goals).set({
      parentId: item.parentId,
      sortOrder: item.sortOrder,
      updatedAt: new Date().toISOString()
    }).where(eq(goals.id, item.id))
  }

  return { ok: true }
})
