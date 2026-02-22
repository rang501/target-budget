import { sql } from 'drizzle-orm'
import { monthFundEntries, monthSpendingEntries, monthAccountEntries, goals } from '../../database/schema'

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

  const fundMonths = await db
    .select({
      year: monthFundEntries.year,
      month: monthFundEntries.month,
      totalFunds: sql<number>`COALESCE(SUM(${monthFundEntries.amount}), 0)`
    })
    .from(monthFundEntries)
    .groupBy(monthFundEntries.year, monthFundEntries.month)

  const spendingMonths = await db
    .select({
      year: monthSpendingEntries.year,
      month: monthSpendingEntries.month,
      totalSpending: sql<number>`COALESCE(SUM(${monthSpendingEntries.amount}), 0)`
    })
    .from(monthSpendingEntries)
    .groupBy(monthSpendingEntries.year, monthSpendingEntries.month)

  const accountMonths = await db
    .select({
      year: monthAccountEntries.year,
      month: monthAccountEntries.month,
      totalAccountContributions: sql<number>`COALESCE(SUM(CASE WHEN ${monthAccountEntries.plannedAmount} > 0 THEN ${monthAccountEntries.plannedAmount} ELSE 0 END), 0)`
    })
    .from(monthAccountEntries)
    .groupBy(monthAccountEntries.year, monthAccountEntries.month)

  // Build goal tree for budget calculations
  const allGoals = await db.select({
    id: goals.id,
    budget: goals.budget,
    deadline: goals.deadline,
    deadlineType: goals.deadlineType,
    done: goals.done,
    parentId: goals.parentId
  }).from(goals)

  const goalTree = buildTree(allGoals, null)

  // Merge into a single map keyed by "year-month"
  const monthMap = new Map<string, { year: number, month: number, totalFunds: number, totalSpending: number, totalAccountContributions: number }>()

  for (const row of fundMonths) {
    const key = `${row.year}-${row.month}`
    monthMap.set(key, {
      year: row.year,
      month: row.month,
      totalFunds: row.totalFunds,
      totalSpending: 0,
      totalAccountContributions: 0
    })
  }

  for (const row of spendingMonths) {
    const key = `${row.year}-${row.month}`
    const existing = monthMap.get(key)
    if (existing) {
      existing.totalSpending = row.totalSpending
    } else {
      monthMap.set(key, {
        year: row.year,
        month: row.month,
        totalFunds: 0,
        totalSpending: row.totalSpending,
        totalAccountContributions: 0
      })
    }
  }

  for (const row of accountMonths) {
    const key = `${row.year}-${row.month}`
    const existing = monthMap.get(key)
    if (existing) {
      existing.totalAccountContributions = row.totalAccountContributions
    } else {
      monthMap.set(key, {
        year: row.year,
        month: row.month,
        totalFunds: 0,
        totalSpending: 0,
        totalAccountContributions: row.totalAccountContributions
      })
    }
  }

  const months = Array.from(monthMap.values())
    .sort((a, b) => b.year - a.year || b.month - a.month)
    .map((m) => {
      const totalGoalBudgets = collectGoalBudgetsForMonth(goalTree, m.year, m.month)
      return {
        ...m,
        totalGoalBudgets,
        remaining: m.totalFunds - m.totalSpending - m.totalAccountContributions - totalGoalBudgets
      }
    })

  return months
})
