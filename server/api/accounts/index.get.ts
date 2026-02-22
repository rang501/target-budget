import { asc, eq } from 'drizzle-orm'
import { accounts } from '../../database/schema'

export default defineEventHandler(async (event) => {
  const db = useDB()
  const query = getQuery(event)

  if (query.active === 'true') {
    return await db.select().from(accounts).where(eq(accounts.active, true)).orderBy(asc(accounts.sortOrder))
  }

  return await db.select().from(accounts).orderBy(asc(accounts.sortOrder))
})
