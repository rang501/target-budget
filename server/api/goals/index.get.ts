import { asc } from 'drizzle-orm'
import { goals } from '../../database/schema'

export default defineEventHandler(async () => {
  const db = useDB()
  return await db.select().from(goals).orderBy(asc(goals.sortOrder))
})
