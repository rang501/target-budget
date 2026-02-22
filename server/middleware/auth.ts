export default defineEventHandler(async (event) => {
  const path = getRequestURL(event).pathname

  // Skip auth for auth routes and non-API routes
  if (
    path.startsWith('/auth/')
    || path.startsWith('/_nuxt/')
    || path === '/api/_health'
    || !path.startsWith('/api/')
  ) {
    return
  }

  const session = await getUserSession(event)
  if (!session?.user) {
    throw createError({ statusCode: 401, message: 'Unauthorized' })
  }

  event.context.user = session.user
})
