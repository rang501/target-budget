import { z } from 'zod'
import { sql } from 'drizzle-orm'
import { accounts } from '../../database/schema'

const schema = z.object({
  label: z.string().min(1, 'Label is required'),
  type: z.enum(['savings', 'credit_card']),
  creditLimit: z.number().nullable().optional()
})

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  const [{ maxSort }] = await db
    .select({ maxSort: sql<number>`COALESCE(MAX(${accounts.sortOrder}), -1)` })
    .from(accounts)

  const [created] = await db.insert(accounts).values({
    label: body.label,
    type: body.type,
    creditLimit: body.creditLimit ?? null,
    sortOrder: (maxSort ?? -1) + 1
  }).returning()

  return created
})
