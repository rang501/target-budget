import { z } from 'zod'
import { eq, and, asc } from 'drizzle-orm'
import { fundSources, spendingCategories, spendingCategoryGroups, monthFundEntries, monthSpendingEntries, accounts, monthAccountEntries } from '../../database/schema'

const querySchema = z.object({
  year: z.coerce.number().int(),
  month: z.coerce.number().int().min(1).max(12)
})

export default defineEventHandler(async (event) => {
  const { year, month } = await getValidatedQuery(event, querySchema.parse)
  const db = useDB()

  // Get all fund entries for this month
  const fundEntries = await db.select({
    fundSourceId: monthFundEntries.fundSourceId,
    amount: monthFundEntries.amount
  }).from(monthFundEntries)
    .where(and(eq(monthFundEntries.year, year), eq(monthFundEntries.month, month)))

  const fundEntryMap = new Map(fundEntries.map(e => [e.fundSourceId, e.amount]))

  // Get all active sources + any inactive ones that have data for this month
  const allSources = await db.select().from(fundSources).orderBy(asc(fundSources.sortOrder))
  const funds = allSources
    .filter(s => s.active || fundEntryMap.has(s.id))
    .map(s => ({
      fundSourceId: s.id,
      label: s.label,
      active: s.active,
      amount: fundEntryMap.get(s.id) ?? 0
    }))

  // Get all spending entries for this month
  const spendingEntries = await db.select({
    spendingCategoryId: monthSpendingEntries.spendingCategoryId,
    amount: monthSpendingEntries.amount
  }).from(monthSpendingEntries)
    .where(and(eq(monthSpendingEntries.year, year), eq(monthSpendingEntries.month, month)))

  const spendingEntryMap = new Map(spendingEntries.map(e => [e.spendingCategoryId, e.amount]))

  // Get all active categories + any inactive ones that have data for this month
  const allCategories = await db.select().from(spendingCategories).orderBy(asc(spendingCategories.sortOrder))
  const allGroups = await db.select().from(spendingCategoryGroups).orderBy(asc(spendingCategoryGroups.sortOrder))
  const groupMap = new Map(allGroups.map(g => [g.id, g]))

  const spending = allCategories
    .filter(c => c.active || spendingEntryMap.has(c.id))
    .map((c) => {
      const group = c.groupId ? groupMap.get(c.groupId) : null
      return {
        spendingCategoryId: c.id,
        label: c.label,
        active: c.active,
        amount: spendingEntryMap.get(c.id) ?? 0,
        groupId: c.groupId,
        groupLabel: group?.label ?? null,
        groupIcon: group?.icon ?? null,
        groupSortOrder: group?.sortOrder ?? null
      }
    })

  // Get all account entries for this month
  const accountEntries = await db.select({
    accountId: monthAccountEntries.accountId,
    plannedAmount: monthAccountEntries.plannedAmount,
    actualBalance: monthAccountEntries.actualBalance
  }).from(monthAccountEntries)
    .where(and(eq(monthAccountEntries.year, year), eq(monthAccountEntries.month, month)))

  const accountEntryMap = new Map(accountEntries.map(e => [e.accountId, e]))

  // Get all active accounts + any inactive ones that have data for this month
  const allAccounts = await db.select().from(accounts).orderBy(asc(accounts.sortOrder))
  const relevantAccounts = allAccounts.filter(a => a.active || accountEntryMap.has(a.id))

  // Compute balances for relevant accounts
  const balances = await computeAllAccountBalances(
    db,
    relevantAccounts.map(a => a.id),
    year,
    month
  )

  const accountsResult = relevantAccounts.map((a) => {
    const entry = accountEntryMap.get(a.id)
    const balance = balances.get(a.id) ?? { balanceBefore: 0, balanceAfter: 0 }
    return {
      accountId: a.id,
      label: a.label,
      type: a.type,
      creditLimit: a.creditLimit,
      active: a.active,
      plannedAmount: entry?.plannedAmount ?? 0,
      actualBalance: entry?.actualBalance ?? null,
      balanceBefore: balance.balanceBefore
    }
  })

  return { year, month, funds, spending, accounts: accountsResult }
})
