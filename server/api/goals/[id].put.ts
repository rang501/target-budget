import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { goals } from '../../database/schema'

const schema = z.object({
  title: z.string().min(1).optional(),
  budget: z.number().nullable().optional(),
  deadline: z.string().nullable().optional(),
  deadlineType: z.enum(['day', 'week', 'month']).nullable().optional(),
  done: z.boolean().optional(),
  notes: z.string().nullable().optional(),
  parentId: z.number().nullable().optional(),
  sortOrder: z.number().optional()
})

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  if (isNaN(id)) throw createError({ statusCode: 400, message: 'Invalid id' })

  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  const [updated] = await db.update(goals).set({
    ...body,
    updatedAt: new Date().toISOString()
  }).where(eq(goals.id, id)).returning()

  if (!updated) throw createError({ statusCode: 404, message: 'Goal not found' })
  return updated
})
