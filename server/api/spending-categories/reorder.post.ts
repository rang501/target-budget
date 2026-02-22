import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { spendingCategories } from '../../database/schema'

const schema = z.object({
  items: z.array(z.object({
    id: z.number(),
    sortOrder: z.number(),
    groupId: z.number().nullable().optional()
  }))
})

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  for (const item of body.items) {
    const set: { sortOrder: number, groupId?: number | null } = { sortOrder: item.sortOrder }
    if (item.groupId !== undefined) set.groupId = item.groupId
    await db.update(spendingCategories).set(set).where(eq(spendingCategories.id, item.id))
  }

  return { ok: true }
})
