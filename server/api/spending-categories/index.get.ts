import { asc, eq } from 'drizzle-orm'
import { spendingCategories } from '../../database/schema'

export default defineEventHandler(async (event) => {
  const db = useDB()
  const query = getQuery(event)

  if (query.active === 'true') {
    return await db.select().from(spendingCategories).where(eq(spendingCategories.active, true)).orderBy(asc(spendingCategories.sortOrder))
  }

  return await db.select().from(spendingCategories).orderBy(asc(spendingCategories.sortOrder))
})
