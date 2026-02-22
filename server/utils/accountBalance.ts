import { eq, asc } from 'drizzle-orm'
import { monthAccountEntries } from '../database/schema'

interface MonthEntry {
  year: number
  month: number
  plannedAmount: number
  actualBalance: number | null
}

/**
 * Compute the accumulated balance for an account up to (year, month).
 *
 * Walks all entries chronologically:
 * - If actualBalance is set for a month, reset running balance to that value
 * - Then add plannedAmount
 *
 * Returns balanceBefore (before this month's planned amount) and balanceAfter.
 */
export async function computeAccountBalance(
  db: ReturnType<typeof useDB>,
  accountId: number,
  targetYear: number,
  targetMonth: number
): Promise<{ balanceBefore: number, balanceAfter: number }> {
  const entries = await db.select({
    year: monthAccountEntries.year,
    month: monthAccountEntries.month,
    plannedAmount: monthAccountEntries.plannedAmount,
    actualBalance: monthAccountEntries.actualBalance,
  }).from(monthAccountEntries)
    .where(eq(monthAccountEntries.accountId, accountId))
    .orderBy(asc(monthAccountEntries.year), asc(monthAccountEntries.month))

  let balance = 0

  for (const entry of entries) {
    // Skip entries after the target month
    if (entry.year > targetYear || (entry.year === targetYear && entry.month > targetMonth)) {
      break
    }

    // If this is the target month, balanceBefore is current balance (after actualBalance reset if any)
    if (entry.year === targetYear && entry.month === targetMonth) {
      if (entry.actualBalance !== null) {
        balance = entry.actualBalance
      }
      const balanceBefore = balance
      balance += entry.plannedAmount
      return { balanceBefore, balanceAfter: balance }
    }

    // For months before target: apply actualBalance reset then add planned
    if (entry.actualBalance !== null) {
      balance = entry.actualBalance
    }
    balance += entry.plannedAmount
  }

  // Target month has no entry yet — balance is the running total so far
  return { balanceBefore: balance, balanceAfter: balance }
}

/**
 * Compute balances for all accounts for a given month.
 * Returns a map of accountId -> { balanceBefore, balanceAfter }
 */
export async function computeAllAccountBalances(
  db: ReturnType<typeof useDB>,
  accountIds: number[],
  targetYear: number,
  targetMonth: number
): Promise<Map<number, { balanceBefore: number, balanceAfter: number }>> {
  const result = new Map<number, { balanceBefore: number, balanceAfter: number }>()

  for (const accountId of accountIds) {
    result.set(accountId, await computeAccountBalance(db, accountId, targetYear, targetMonth))
  }

  return result
}
