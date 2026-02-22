import { z } from 'zod'
import { sql } from 'drizzle-orm'
import { spendingCategoryGroups } from '../../database/schema'

const schema = z.object({
  label: z.string().min(1, 'Label is required'),
  icon: z.string().min(1).default('i-lucide-folder')
})

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  const [{ maxSort }] = await db
    .select({ maxSort: sql<number>`COALESCE(MAX(${spendingCategoryGroups.sortOrder}), -1)` })
    .from(spendingCategoryGroups)

  const [created] = await db.insert(spendingCategoryGroups).values({
    label: body.label,
    icon: body.icon,
    sortOrder: (maxSort ?? -1) + 1
  }).returning()

  return created
})
