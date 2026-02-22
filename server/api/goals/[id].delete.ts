import { eq } from 'drizzle-orm'
import { goals } from '../../database/schema'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  if (isNaN(id)) throw createError({ statusCode: 400, message: 'Invalid id' })

  const db = useDB()
  const [deleted] = await db.delete(goals).where(eq(goals.id, id)).returning()

  if (!deleted) throw createError({ statusCode: 404, message: 'Goal not found' })
  return { ok: true }
})
