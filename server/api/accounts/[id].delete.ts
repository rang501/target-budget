import { eq, and } from 'drizzle-orm'
import { accounts, monthAccountEntries } from '../../database/schema'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  const db = useDB()

  // Clean up zero-amount entries so they don't block deletion
  await db.delete(monthAccountEntries).where(
    and(eq(monthAccountEntries.accountId, id), eq(monthAccountEntries.plannedAmount, 0))
  )

  // Check if any non-zero month entries remain
  const entries = await db.select({ id: monthAccountEntries.id }).from(monthAccountEntries)
    .where(eq(monthAccountEntries.accountId, id)).limit(1)

  if (entries.length > 0) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Cannot delete: this account has month data. Deactivate it instead.'
    })
  }

  await db.delete(accounts).where(eq(accounts.id, id))
  return { ok: true }
})
