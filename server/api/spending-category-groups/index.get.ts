import { asc } from 'drizzle-orm'
import { spendingCategoryGroups } from '../../database/schema'

export default defineEventHandler(async () => {
  const db = useDB()
  return await db.select().from(spendingCategoryGroups).orderBy(asc(spendingCategoryGroups.sortOrder))
})
