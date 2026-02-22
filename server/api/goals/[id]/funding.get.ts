import { eq } from 'drizzle-orm'
import { goalAccountFunding, accounts } from '../../../database/schema'

export default defineEventHandler(async (event) => {
  const goalId = Number(getRouterParam(event, 'id'))
  const db = useDB()

  const rows = await db.select({
    accountId: goalAccountFunding.accountId,
    amount: goalAccountFunding.amount,
    accountLabel: accounts.label,
    accountType: accounts.type,
  })
    .from(goalAccountFunding)
    .innerJoin(accounts, eq(goalAccountFunding.accountId, accounts.id))
    .where(eq(goalAccountFunding.goalId, goalId))

  return rows
})
