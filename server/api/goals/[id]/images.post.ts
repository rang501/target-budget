import { eq } from 'drizzle-orm'
import { goals, goalImages } from '../../../database/schema'

export default defineEventHandler(async (event) => {
  const goalId = Number(getRouterParam(event, 'id'))
  if (isNaN(goalId)) throw createError({ statusCode: 400, message: 'Invalid id' })

  const db = useDB()

  // Verify goal exists
  const goal = await db.query.goals.findFirst({
    where: eq(goals.id, goalId)
  })
  if (!goal) throw createError({ statusCode: 404, message: 'Goal not found' })

  const formData = await readMultipartFormData(event)
  if (!formData || formData.length === 0) {
    throw createError({ statusCode: 400, message: 'No files uploaded' })
  }

  const created = []
  for (const file of formData) {
    if (!file.filename || !file.type?.startsWith('image/')) continue

    const [image] = await db.insert(goalImages).values({
      goalId,
      filename: file.filename,
      mimeType: file.type,
      data: file.data
    }).returning({
      id: goalImages.id,
      filename: goalImages.filename,
      mimeType: goalImages.mimeType,
      createdAt: goalImages.createdAt
    })

    created.push(image)
  }

  return created
})
