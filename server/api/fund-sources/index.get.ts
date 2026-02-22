import { asc, eq } from 'drizzle-orm'
import { fundSources } from '../../database/schema'

export default defineEventHandler(async (event) => {
  const db = useDB()
  const query = getQuery(event)

  if (query.active === 'true') {
    return await db.select().from(fundSources).where(eq(fundSources.active, true)).orderBy(asc(fundSources.sortOrder))
  }

  return await db.select().from(fundSources).orderBy(asc(fundSources.sortOrder))
})
