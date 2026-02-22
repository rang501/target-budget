import { users } from '../../database/schema'

export default defineEventHandler(async (event) => {
  const user = event.context.user
  if (user?.role !== 'admin') {
    throw createError({ statusCode: 403, message: 'Admin access required' })
  }

  const db = useDB()
  return await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      avatarUrl: users.avatarUrl,
      role: users.role,
      approved: users.approved,
      createdAt: users.createdAt
    })
    .from(users)
})
