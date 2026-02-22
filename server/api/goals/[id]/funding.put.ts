import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { goalAccountFunding, goals } from '../../../database/schema'

const schema = z.object({
  funding: z.array(z.object({
    accountId: z.number(),
    amount: z.number().min(0)
  }))
})

export default defineEventHandler(async (event) => {
  const goalId = Number(getRouterParam(event, 'id'))
  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  // Validate goal exists and check budget
  const [goal] = await db.select({ budget: goals.budget }).from(goals).where(eq(goals.id, goalId)).limit(1)
  if (!goal) throw createError({ statusCode: 404, statusMessage: 'Goal not found' })

  const totalFunding = body.funding.reduce((sum, f) => sum + f.amount, 0)
  if (goal.budget && totalFunding > goal.budget) {
    throw createError({ statusCode: 400, statusMessage: 'Total account funding exceeds goal budget' })
  }

  // Delete existing funding and replace
  await db.delete(goalAccountFunding).where(eq(goalAccountFunding.goalId, goalId))

  for (const item of body.funding) {
    if (item.amount > 0) {
      await db.insert(goalAccountFunding).values({
        goalId,
        accountId: item.accountId,
        amount: item.amount
      })
    }
  }

  return { ok: true }
})
