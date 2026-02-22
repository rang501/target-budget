import { eq, and } from 'drizzle-orm'
import { spendingCategories, monthSpendingEntries } from '../../database/schema'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  const db = useDB()

  // Clean up zero-amount entries so they don't block deletion
  await db.delete(monthSpendingEntries).where(
    and(eq(monthSpendingEntries.spendingCategoryId, id), eq(monthSpendingEntries.amount, 0))
  )

  // Check if any non-zero month entries remain
  const entries = await db.select({ id: monthSpendingEntries.id }).from(monthSpendingEntries)
    .where(eq(monthSpendingEntries.spendingCategoryId, id)).limit(1)

  if (entries.length > 0) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Cannot delete: this category has month data. Deactivate it instead.'
    })
  }

  await db.delete(spendingCategories).where(eq(spendingCategories.id, id))
  return { ok: true }
})
