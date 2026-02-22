import { z } from 'zod'
import { eq, and, isNull, sql } from 'drizzle-orm'
import { goals } from '../../database/schema'

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  budget: z.number().nullable().optional(),
  deadline: z.string().nullable().optional(),
  deadlineType: z.enum(['day', 'week', 'month']).nullable().optional(),
  notes: z.string().nullable().optional(),
  parentId: z.number().nullable().optional()
})

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  // Auto-assign sort order as max + 1 among siblings
  const siblings = await db
    .select({ maxSort: sql<number>`COALESCE(MAX(${goals.sortOrder}), -1)` })
    .from(goals)
    .where(
      body.parentId
        ? eq(goals.parentId, body.parentId)
        : isNull(goals.parentId)
    )

  const sortOrder = (siblings[0]?.maxSort ?? -1) + 1

  const [created] = await db.insert(goals).values({
    title: body.title,
    budget: body.budget ?? null,
    deadline: body.deadline ?? null,
    deadlineType: body.deadlineType ?? null,
    notes: body.notes ?? null,
    parentId: body.parentId ?? null,
    sortOrder
  }).returning()

  return created
})
