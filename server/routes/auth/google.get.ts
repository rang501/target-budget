import { eq } from 'drizzle-orm'
import { users } from '../../database/schema'

export default defineOAuthGoogleEventHandler({
  config: {
    scope: [
      'openid',
      'email',
      'profile',
      'https://www.googleapis.com/auth/calendar.readonly'
    ],
    authorizationParams: {
      access_type: 'offline',
      prompt: 'consent'
    }
  },
  async onSuccess(event, { user: googleUser, tokens }) {
    const db = useDB()

    const existingUser = await db.query.users.findFirst({
      where: eq(users.email, googleUser.email)
    })

    if (existingUser) {
      await db.update(users).set({
        googleAccessToken: tokens.access_token,
        googleRefreshToken: tokens.refresh_token || existingUser.googleRefreshToken,
        googleTokenExpiresAt: tokens.expires_in
          ? Math.floor(Date.now() / 1000) + tokens.expires_in
          : existingUser.googleTokenExpiresAt,
        name: googleUser.name || existingUser.name,
        avatarUrl: googleUser.picture || existingUser.avatarUrl
      }).where(eq(users.id, existingUser.id))

      if (!existingUser.approved && existingUser.role !== 'admin') {
        return sendRedirect(event, '/pending-approval')
      }

      await setUserSession(event, {
        user: {
          id: existingUser.id,
          email: existingUser.email,
          name: existingUser.name,
          avatarUrl: existingUser.avatarUrl,
          role: existingUser.role
        }
      })
      return sendRedirect(event, '/')
    }

    // New user - check if first user (becomes admin)
    const allUsers = await db.select({ id: users.id }).from(users)
    const isFirstUser = allUsers.length === 0

    const [newUser] = await db.insert(users).values({
      email: googleUser.email,
      name: googleUser.name || googleUser.email,
      avatarUrl: googleUser.picture,
      role: isFirstUser ? 'admin' : 'user',
      approved: isFirstUser,
      googleAccessToken: tokens.access_token,
      googleRefreshToken: tokens.refresh_token,
      googleTokenExpiresAt: tokens.expires_in
        ? Math.floor(Date.now() / 1000) + tokens.expires_in
        : null
    }).returning()

    if (!isFirstUser) {
      return sendRedirect(event, '/pending-approval')
    }

    await setUserSession(event, {
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        avatarUrl: newUser.avatarUrl,
        role: newUser.role
      }
    })
    return sendRedirect(event, '/')
  },
  onError(event, error) {
    console.error('Google OAuth error:', error)
    return sendRedirect(event, '/login?error=auth_failed')
  }
})
