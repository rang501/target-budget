import { z } from 'zod'
import { eq, and } from 'drizzle-orm'
import { monthFundEntries, monthSpendingEntries, monthAccountEntries } from '../../database/schema'

const schema = z.object({
  sourceYear: z.number().int(),
  sourceMonth: z.number().int().min(1).max(12),
  targetYear: z.number().int(),
  targetMonth: z.number().int().min(1).max(12)
})

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  // Copy fund entries
  const sourceFunds = await db.select().from(monthFundEntries)
    .where(and(eq(monthFundEntries.year, body.sourceYear), eq(monthFundEntries.month, body.sourceMonth)))

  for (const entry of sourceFunds) {
    const existing = await db.select({ id: monthFundEntries.id }).from(monthFundEntries)
      .where(and(
        eq(monthFundEntries.year, body.targetYear),
        eq(monthFundEntries.month, body.targetMonth),
        eq(monthFundEntries.fundSourceId, entry.fundSourceId)
      )).limit(1)

    if (existing.length > 0) {
      await db.update(monthFundEntries).set({ amount: entry.amount })
        .where(eq(monthFundEntries.id, existing[0].id))
    } else {
      await db.insert(monthFundEntries).values({
        year: body.targetYear,
        month: body.targetMonth,
        fundSourceId: entry.fundSourceId,
        amount: entry.amount
      })
    }
  }

  // Copy spending entries
  const sourceSpending = await db.select().from(monthSpendingEntries)
    .where(and(eq(monthSpendingEntries.year, body.sourceYear), eq(monthSpendingEntries.month, body.sourceMonth)))

  for (const entry of sourceSpending) {
    const existing = await db.select({ id: monthSpendingEntries.id }).from(monthSpendingEntries)
      .where(and(
        eq(monthSpendingEntries.year, body.targetYear),
        eq(monthSpendingEntries.month, body.targetMonth),
        eq(monthSpendingEntries.spendingCategoryId, entry.spendingCategoryId)
      )).limit(1)

    if (existing.length > 0) {
      await db.update(monthSpendingEntries).set({ amount: entry.amount })
        .where(eq(monthSpendingEntries.id, existing[0].id))
    } else {
      await db.insert(monthSpendingEntries).values({
        year: body.targetYear,
        month: body.targetMonth,
        spendingCategoryId: entry.spendingCategoryId,
        amount: entry.amount
      })
    }
  }

  // Copy account entries (plannedAmount only, NOT actualBalance)
  const sourceAccounts = await db.select().from(monthAccountEntries)
    .where(and(eq(monthAccountEntries.year, body.sourceYear), eq(monthAccountEntries.month, body.sourceMonth)))

  for (const entry of sourceAccounts) {
    const existing = await db.select({ id: monthAccountEntries.id }).from(monthAccountEntries)
      .where(and(
        eq(monthAccountEntries.year, body.targetYear),
        eq(monthAccountEntries.month, body.targetMonth),
        eq(monthAccountEntries.accountId, entry.accountId)
      )).limit(1)

    if (existing.length > 0) {
      await db.update(monthAccountEntries).set({ plannedAmount: entry.plannedAmount })
        .where(eq(monthAccountEntries.id, existing[0].id))
    } else {
      await db.insert(monthAccountEntries).values({
        year: body.targetYear,
        month: body.targetMonth,
        accountId: entry.accountId,
        plannedAmount: entry.plannedAmount
      })
    }
  }

  return { ok: true }
})
