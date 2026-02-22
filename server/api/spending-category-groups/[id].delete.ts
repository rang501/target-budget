import { eq } from 'drizzle-orm'
import { spendingCategoryGroups, spendingCategories } from '../../database/schema'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  const db = useDB()

  // Reassign categories in this group to ungrouped
  await db.update(spendingCategories).set({ groupId: null }).where(eq(spendingCategories.groupId, id))

  await db.delete(spendingCategoryGroups).where(eq(spendingCategoryGroups.id, id))
  return { ok: true }
})
