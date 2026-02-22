import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { users } from '../../database/schema'

const schema = z.object({
  approved: z.boolean().optional(),
  role: z.enum(['admin', 'user']).optional()
})

export default defineEventHandler(async (event) => {
  const currentUser = event.context.user
  if (currentUser?.role !== 'admin') {
    throw createError({ statusCode: 403, message: 'Admin access required' })
  }

  const id = Number(getRouterParam(event, 'id'))
  if (isNaN(id)) throw createError({ statusCode: 400, message: 'Invalid id' })

  const body = await readValidatedBody(event, schema.parse)
  const db = useDB()

  const [updated] = await db.update(users).set(body).where(eq(users.id, id)).returning({
    id: users.id,
    email: users.email,
    name: users.name,
    role: users.role,
    approved: users.approved
  })

  if (!updated) throw createError({ statusCode: 404, message: 'User not found' })
  return updated
})
