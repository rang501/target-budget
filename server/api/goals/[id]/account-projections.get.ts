import { eq, ne, and, sql } from 'drizzle-orm'
import { goals, accounts, goalAccountFunding } from '../../../database/schema'

export default defineEventHandler(async (event) => {
  const goalId = Number(getRouterParam(event, 'id'))
  const db = useDB()

  // Get the goal's deadline
  const [goal] = await db.select({
    deadline: goals.deadline,
    deadlineType: goals.deadlineType,
  }).from(goals).where(eq(goals.id, goalId)).limit(1)

  if (!goal?.deadline) return []

  // Parse deadline to target year/month
  const deadlineDate = new Date(goal.deadline + 'T00:00:00')
  const targetYear = deadlineDate.getFullYear()
  const targetMonth = deadlineDate.getMonth() + 1

  // Get all active accounts
  const activeAccounts = await db.select().from(accounts).where(eq(accounts.active, true))
  if (!activeAccounts.length) return []

  // Compute projected balances at the target month
  const balances = await computeAllAccountBalances(
    db,
    activeAccounts.map(a => a.id),
    targetYear,
    targetMonth
  )

  // Get total funding from OTHER goals for each account
  const otherFunding = await db.select({
    accountId: goalAccountFunding.accountId,
    totalAmount: sql<number>`COALESCE(SUM(${goalAccountFunding.amount}), 0)`
  })
    .from(goalAccountFunding)
    .where(ne(goalAccountFunding.goalId, goalId))
    .groupBy(goalAccountFunding.accountId)

  const otherFundingMap = new Map(otherFunding.map(f => [f.accountId, f.totalAmount]))

  return activeAccounts.map(a => {
    const balance = balances.get(a.id)
    const projected = balance?.balanceAfter ?? 0
    const otherGoalsFunding = otherFundingMap.get(a.id) ?? 0
    return {
      accountId: a.id,
      label: a.label,
      type: a.type,
      projectedBalance: projected,
      otherGoalsFunding,
      available: projected - otherGoalsFunding,
    }
  })
})
