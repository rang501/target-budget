import { eq, and } from 'drizzle-orm'
import { fundSources, monthFundEntries } from '../../database/schema'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  const db = useDB()

  // Clean up zero-amount entries so they don't block deletion
  await db.delete(monthFundEntries).where(
    and(eq(monthFundEntries.fundSourceId, id), eq(monthFundEntries.amount, 0))
  )

  // Check if any non-zero month entries remain
  const entries = await db.select({ id: monthFundEntries.id }).from(monthFundEntries)
    .where(eq(monthFundEntries.fundSourceId, id)).limit(1)

  if (entries.length > 0) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Cannot delete: this source has month data. Deactivate it instead.'
    })
  }

  await db.delete(fundSources).where(eq(fundSources.id, id))
  return { ok: true }
})
