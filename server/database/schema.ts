import type { AnySQLiteColumn } from 'drizzle-orm/sqlite-core'
import { sqliteTable, text, integer, real, blob, uniqueIndex } from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  avatarUrl: text('avatar_url'),
  role: text('role', { enum: ['admin', 'user'] }).notNull().default('user'),
  approved: integer('approved', { mode: 'boolean' }).notNull().default(false),
  googleAccessToken: text('google_access_token'),
  googleRefreshToken: text('google_refresh_token'),
  googleTokenExpiresAt: integer('google_token_expires_at'),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`)
})

export const goals = sqliteTable('goals', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  budget: real('budget'),
  deadline: text('deadline'),
  deadlineType: text('deadline_type', { enum: ['day', 'week', 'month'] }),
  done: integer('done', { mode: 'boolean' }).notNull().default(false),
  notes: text('notes'),
  parentId: integer('parent_id').references((): AnySQLiteColumn => goals.id, { onDelete: 'cascade' }),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`)
})

export const goalImages = sqliteTable('goal_images', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  goalId: integer('goal_id').notNull().references(() => goals.id, { onDelete: 'cascade' }),
  filename: text('filename').notNull(),
  mimeType: text('mime_type').notNull(),
  data: blob('data', { mode: 'buffer' }).notNull(),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`)
})

// --- Month Funds ---

export const fundSources = sqliteTable('fund_sources', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  label: text('label').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`)
})

export const spendingCategoryGroups = sqliteTable('spending_category_groups', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  label: text('label').notNull(),
  icon: text('icon').notNull().default('i-lucide-folder'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`)
})

export const spendingCategories = sqliteTable('spending_categories', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  label: text('label').notNull(),
  groupId: integer('group_id').references(() => spendingCategoryGroups.id, { onDelete: 'set null' }),
  sortOrder: integer('sort_order').notNull().default(0),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`)
})

export const monthFundEntries = sqliteTable('month_fund_entries', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  year: integer('year').notNull(),
  month: integer('month').notNull(),
  fundSourceId: integer('fund_source_id').notNull().references(() => fundSources.id, { onDelete: 'cascade' }),
  amount: real('amount').notNull().default(0)
}, table => [
  uniqueIndex('month_fund_entries_unique').on(table.year, table.month, table.fundSourceId)
])

export const monthSpendingEntries = sqliteTable('month_spending_entries', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  year: integer('year').notNull(),
  month: integer('month').notNull(),
  spendingCategoryId: integer('spending_category_id').notNull().references(() => spendingCategories.id, { onDelete: 'cascade' }),
  amount: real('amount').notNull().default(0)
}, table => [
  uniqueIndex('month_spending_entries_unique').on(table.year, table.month, table.spendingCategoryId)
])

// --- Accounts (Savings & Credit Cards) ---

export const accounts = sqliteTable('accounts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  label: text('label').notNull(),
  type: text('type', { enum: ['savings', 'credit_card'] }).notNull(),
  creditLimit: real('credit_limit'),
  sortOrder: integer('sort_order').notNull().default(0),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`)
})

export const monthAccountEntries = sqliteTable('month_account_entries', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  year: integer('year').notNull(),
  month: integer('month').notNull(),
  accountId: integer('account_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
  plannedAmount: real('planned_amount').notNull().default(0),
  actualBalance: real('actual_balance')
}, table => [
  uniqueIndex('month_account_entries_unique').on(table.year, table.month, table.accountId)
])

export const goalAccountFunding = sqliteTable('goal_account_funding', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  goalId: integer('goal_id').notNull().references(() => goals.id, { onDelete: 'cascade' }),
  accountId: integer('account_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
  amount: real('amount').notNull().default(0)
}, table => [
  uniqueIndex('goal_account_funding_unique').on(table.goalId, table.accountId)
])
