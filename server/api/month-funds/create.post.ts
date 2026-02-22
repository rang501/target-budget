import { z } from 'zod'
import { eq, and, asc } from 'drizzle-orm'
import { fundSources, spendingCategories, monthFundEntries, monthSpendingEntries, accounts, monthAccountEntries } from '../../database/schema'

const schema = z.object({
  year: z.coerce.number().int(),
  month: z.coerce.number().int().min(1).max(12),
  copyFromPrevious: z.coerce.boolean().optional()
})

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  // Check if month already has entries
  const existingFund = await db.select({ id: monthFundEntries.id }).from(monthFundEntries)
    .where(and(eq(monthFundEntries.year, body.year), eq(monthFundEntries.month, body.month)))
    .limit(1)
  const existingSpending = await db.select({ id: monthSpendingEntries.id }).from(monthSpendingEntries)
    .where(and(eq(monthSpendingEntries.year, body.year), eq(monthSpendingEntries.month, body.month)))
    .limit(1)

  if (existingFund.length > 0 || existingSpending.length > 0) {
    throw createError({ statusCode: 409, statusMessage: 'This month already exists' })
  }

  let copiedFrom: { year: number, month: number } | null = null

  if (body.copyFromPrevious) {
    // Calculate previous month
    let sourceYear = body.year
    let sourceMonth = body.month - 1
    if (sourceMonth < 1) {
      sourceMonth = 12
      sourceYear--
    }

    // Check if previous month exists
    const prevFunds = await db.select().from(monthFundEntries)
      .where(and(eq(monthFundEntries.year, sourceYear), eq(monthFundEntries.month, sourceMonth)))
    const prevSpending = await db.select().from(monthSpendingEntries)
      .where(and(eq(monthSpendingEntries.year, sourceYear), eq(monthSpendingEntries.month, sourceMonth)))

    if (prevFunds.length > 0 || prevSpending.length > 0) {
      copiedFrom = { year: sourceYear, month: sourceMonth }

      for (const entry of prevFunds) {
        await db.insert(monthFundEntries).values({
          year: body.year,
          month: body.month,
          fundSourceId: entry.fundSourceId,
          amount: entry.amount
        })
      }

      for (const entry of prevSpending) {
        await db.insert(monthSpendingEntries).values({
          year: body.year,
          month: body.month,
          spendingCategoryId: entry.spendingCategoryId,
          amount: entry.amount
        })
      }

      // Copy account entries (plannedAmount only, NOT actualBalance)
      const prevAccounts = await db.select().from(monthAccountEntries)
        .where(and(eq(monthAccountEntries.year, sourceYear), eq(monthAccountEntries.month, sourceMonth)))

      for (const entry of prevAccounts) {
        await db.insert(monthAccountEntries).values({
          year: body.year,
          month: body.month,
          accountId: entry.accountId,
          plannedAmount: entry.plannedAmount
        })
      }
    }
  }

  if (!copiedFrom) {
    // Initialize with all active sources/categories at 0
    const activeSources = await db.select().from(fundSources)
      .where(eq(fundSources.active, true)).orderBy(asc(fundSources.sortOrder))

    for (const source of activeSources) {
      await db.insert(monthFundEntries).values({
        year: body.year,
        month: body.month,
        fundSourceId: source.id,
        amount: 0
      })
    }

    const activeCategories = await db.select().from(spendingCategories)
      .where(eq(spendingCategories.active, true)).orderBy(asc(spendingCategories.sortOrder))

    for (const cat of activeCategories) {
      await db.insert(monthSpendingEntries).values({
        year: body.year,
        month: body.month,
        spendingCategoryId: cat.id,
        amount: 0
      })
    }

    // Initialize active accounts with 0 planned amount
    const activeAccounts = await db.select().from(accounts)
      .where(eq(accounts.active, true)).orderBy(asc(accounts.sortOrder))

    for (const account of activeAccounts) {
      await db.insert(monthAccountEntries).values({
        year: body.year,
        month: body.month,
        accountId: account.id,
        plannedAmount: 0
      })
    }
  }

  return { ok: true, year: body.year, month: body.month, copiedFrom }
})
