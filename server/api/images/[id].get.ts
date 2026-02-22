import { eq } from 'drizzle-orm'
import { goalImages } from '../../database/schema'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  if (isNaN(id)) throw createError({ statusCode: 400, message: 'Invalid id' })

  const db = useDB()
  const image = await db.query.goalImages.findFirst({
    where: eq(goalImages.id, id)
  })

  if (!image) throw createError({ statusCode: 404, message: 'Image not found' })

  setResponseHeader(event, 'Content-Type', image.mimeType)
  setResponseHeader(event, 'Cache-Control', 'public, max-age=86400')
  return image.data
})
