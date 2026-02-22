import { z } from 'zod'
import { sql } from 'drizzle-orm'
import { spendingCategories } from '../../database/schema'

const schema = z.object({
  label: z.string().min(1, 'Label is required'),
  groupId: z.number().nullable().optional()
})

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  const [{ maxSort }] = await db
    .select({ maxSort: sql<number>`COALESCE(MAX(${spendingCategories.sortOrder}), -1)` })
    .from(spendingCategories)

  const [created] = await db.insert(spendingCategories).values({
    label: body.label,
    groupId: body.groupId ?? null,
    sortOrder: (maxSort ?? -1) + 1
  }).returning()

  return created
})
