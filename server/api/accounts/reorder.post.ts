import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { accounts } from '../../database/schema'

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
    await db.update(accounts).set({ sortOrder: item.sortOrder }).where(eq(accounts.id, item.id))
  }

  return { ok: true }
})
