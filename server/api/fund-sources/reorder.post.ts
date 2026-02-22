import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { fundSources } from '../../database/schema'

const schema = z.object({
  items: z.array(z.object({
    id: z.number(),
    sortOrder: z.number()
  }))
})

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  for (const item of body.items) {
    await db.update(fundSources).set({ sortOrder: item.sortOrder }).where(eq(fundSources.id, item.id))
  }

  return { ok: true }
})
