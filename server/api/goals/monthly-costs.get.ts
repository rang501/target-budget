import { sql } from 'drizzle-orm'
import { goals, monthAccountEntries, monthSpendingEntries } from '../../database/schema'

interface GoalRow {
  id: number
  budget: number | null
  deadline: string | null
  deadlineType: string | null
  done: boolean
  parentId: number | null
}

interface TreeItem {
  goal: GoalRow
  totalBudget: number
  children: TreeItem[]
}

function buildTree(allGoals: GoalRow[], parentId: number | null): TreeItem[] {
  return allGoals
    .filter(g => g.parentId === parentId)
    .map((g) => {
      const children = buildTree(allGoals, g.id)
      const childBudgetSum = children.reduce((sum, c) => sum + c.totalBudget, 0)
      return {
        goal: g,
        totalBudget: (g.budget || 0) + childBudgetSum,
        children
      }
    })
}

function deadlineMatchesMonth(deadline: string, deadlineType: string | null, year: number, month: number): boolean {
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`
  switch (deadlineType) {
    case 'month':
    case 'day':
      return deadline.startsWith(monthPrefix)
    case 'week': {
      const weekDate = new Date(deadline + 'T00:00:00')
      const day = weekDate.getDay()
      const mondayOffset = weekDate.getDate() - day + (day === 0 ? -6 : 1)
      const weekStart = new Date(weekDate)
      weekStart.setDate(mondayOffset)
      const weekEnd = new Date(weekStart)
      weekEnd.setDate(weekEnd.getDate() + 6)
      const monthStart = new Date(year, month - 1, 1)
      const monthEnd = new Date(year, month, 0)
      return weekStart <= monthEnd && weekEnd >= monthStart
    }
    default:
      return false
  }
}

function collectGoalBudgetsForMonth(items: TreeItem[], year: number, month: number): number {
  let total = 0
  for (const item of items) {
    if (item.goal.done) continue
    if (item.goal.deadline && deadlineMatchesMonth(item.goal.deadline, item.goal.deadlineType, year, month)) {
      total += item.totalBudget
      continue
    }
    if (item.children.length) {
      total += collectGoalBudgetsForMonth(item.children, year, month)
    }
  }
  return total
}

export default defineEventHandler(async () => {
  const db = useDB()

  const allGoals = await db.select({
    id: goals.id,
    budget: goals.budget,
    deadline: goals.deadline,
    deadlineType: goals.deadlineType,
    done: goals.done,
    parentId: goals.parentId,
  }).from(goals)

  const goalTree = buildTree(allGoals, null)

  // Get account contributions grouped by month
  const accountMonths = await db
    .select({
      year: monthAccountEntries.year,
      month: monthAccountEntries.month,
      total: sql<number>`COALESCE(SUM(CASE WHEN ${monthAccountEntries.plannedAmount} > 0 THEN ${monthAccountEntries.plannedAmount} ELSE 0 END), 0)`
    })
    .from(monthAccountEntries)
    .groupBy(monthAccountEntries.year, monthAccountEntries.month)

  const accountMap = new Map(accountMonths.map(r => [`${r.year}-${r.month}`, r.total]))

  // Get spending grouped by month
  const spendingMonths = await db
    .select({
      year: monthSpendingEntries.year,
      month: monthSpendingEntries.month,
      total: sql<number>`COALESCE(SUM(${monthSpendingEntries.amount}), 0)`
    })
    .from(monthSpendingEntries)
    .groupBy(monthSpendingEntries.year, monthSpendingEntries.month)

  const spendingMap = new Map(spendingMonths.map(r => [`${r.year}-${r.month}`, r.total]))

  // Generate 12 months: 6 months back + current + 5 months ahead
  const now = new Date()
  const months: Array<{ year: number, month: number, label: string, goals: number, accounts: number, spending: number }> = []

  for (let offset = -6; offset <= 5; offset++) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1)
    const year = d.getFullYear()
    const month = d.getMonth() + 1
    const label = d.toLocaleDateString('en-US', { month: 'short' })
    const goalAmount = collectGoalBudgetsForMonth(goalTree, year, month)
    const accountAmount = accountMap.get(`${year}-${month}`) ?? 0
    const spendingAmount = spendingMap.get(`${year}-${month}`) ?? 0
    months.push({ year, month, label, goals: goalAmount, accounts: accountAmount, spending: spendingAmount })
  }

  return months
})
