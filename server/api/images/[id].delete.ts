import { eq } from 'drizzle-orm'
import { goalImages } from '../../database/schema'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  if (isNaN(id)) throw createError({ statusCode: 400, message: 'Invalid id' })

  const db = useDB()
  const [deleted] = await db.delete(goalImages).where(eq(goalImages.id, id)).returning()

  if (!deleted) throw createError({ statusCode: 404, message: 'Image not found' })
  return { ok: true }
})
