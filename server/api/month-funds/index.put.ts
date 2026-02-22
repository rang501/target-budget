import { z } from 'zod'
import { eq, and } from 'drizzle-orm'
import { monthFundEntries, monthSpendingEntries, monthAccountEntries } from '../../database/schema'

const schema = z.object({
  year: z.number().int(),
  month: z.number().int().min(1).max(12),
  funds: z.array(z.object({
    fundSourceId: z.number(),
    amount: z.number()
  })),
  spending: z.array(z.object({
    spendingCategoryId: z.number(),
    amount: z.number()
  })),
  accounts: z.array(z.object({
    accountId: z.number(),
    plannedAmount: z.number(),
    actualBalance: z.number().nullable().optional()
  })).optional()
})

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  // Upsert fund entries
  for (const entry of body.funds) {
    const existing = await db.select({ id: monthFundEntries.id }).from(monthFundEntries)
      .where(and(
        eq(monthFundEntries.year, body.year),
        eq(monthFundEntries.month, body.month),
        eq(monthFundEntries.fundSourceId, entry.fundSourceId)
      )).limit(1)

    if (existing.length > 0) {
      await db.update(monthFundEntries).set({ amount: entry.amount })
        .where(eq(monthFundEntries.id, existing[0].id))
    } else {
      await db.insert(monthFundEntries).values({
        year: body.year,
        month: body.month,
        fundSourceId: entry.fundSourceId,
        amount: entry.amount
      })
    }
  }

  // Upsert spending entries
  for (const entry of body.spending) {
    const existing = await db.select({ id: monthSpendingEntries.id }).from(monthSpendingEntries)
      .where(and(
        eq(monthSpendingEntries.year, body.year),
        eq(monthSpendingEntries.month, body.month),
        eq(monthSpendingEntries.spendingCategoryId, entry.spendingCategoryId)
      )).limit(1)

    if (existing.length > 0) {
      await db.update(monthSpendingEntries).set({ amount: entry.amount })
        .where(eq(monthSpendingEntries.id, existing[0].id))
    } else {
      await db.insert(monthSpendingEntries).values({
        year: body.year,
        month: body.month,
        spendingCategoryId: entry.spendingCategoryId,
        amount: entry.amount
      })
    }
  }

  // Upsert account entries
  if (body.accounts) {
    for (const entry of body.accounts) {
      const existing = await db.select({ id: monthAccountEntries.id }).from(monthAccountEntries)
        .where(and(
          eq(monthAccountEntries.year, body.year),
          eq(monthAccountEntries.month, body.month),
          eq(monthAccountEntries.accountId, entry.accountId)
        )).limit(1)

      if (existing.length > 0) {
        await db.update(monthAccountEntries).set({
          plannedAmount: entry.plannedAmount,
          actualBalance: entry.actualBalance ?? null
        }).where(eq(monthAccountEntries.id, existing[0].id))
      } else {
        await db.insert(monthAccountEntries).values({
          year: body.year,
          month: body.month,
          accountId: entry.accountId,
          plannedAmount: entry.plannedAmount,
          actualBalance: entry.actualBalance ?? null
        })
      }
    }
  }

  return { ok: true }
})
