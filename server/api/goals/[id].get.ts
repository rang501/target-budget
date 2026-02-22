import { eq } from 'drizzle-orm'
import { goals, goalImages } from '../../database/schema'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  if (isNaN(id)) throw createError({ statusCode: 400, message: 'Invalid id' })

  const db = useDB()

  const goal = await db.query.goals.findFirst({
    where: eq(goals.id, id)
  })
  if (!goal) throw createError({ statusCode: 404, message: 'Goal not found' })

  const images = await db
    .select({
      id: goalImages.id,
      filename: goalImages.filename,
      mimeType: goalImages.mimeType,
      createdAt: goalImages.createdAt
    })
    .from(goalImages)
    .where(eq(goalImages.goalId, id))

  return { ...goal, images }
})
