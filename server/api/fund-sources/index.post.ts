import { z } from 'zod'
import { sql } from 'drizzle-orm'
import { fundSources } from '../../database/schema'

const schema = z.object({
  label: z.string().min(1, 'Label is required')
})

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  const [{ maxSort }] = await db
    .select({ maxSort: sql<number>`COALESCE(MAX(${fundSources.sortOrder}), -1)` })
    .from(fundSources)

  const [created] = await db.insert(fundSources).values({
    label: body.label,
    sortOrder: (maxSort ?? -1) + 1
  }).returning()

  return created
})
