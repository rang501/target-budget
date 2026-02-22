import { google } from 'googleapis'
import { eq } from 'drizzle-orm'
import { users } from '../../database/schema'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const timeMin = query.timeMin as string
  const timeMax = query.timeMax as string

  if (!timeMin || !timeMax) {
    throw createError({ statusCode: 400, message: 'timeMin and timeMax are required' })
  }

  const db = useDB()
  const userId = event.context.user?.id
  if (!userId) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const user = await db.query.users.findFirst({
    where: eq(users.id, userId)
  })

  if (!user?.googleAccessToken) {
    return { events: [], connected: false }
  }

  const config = useRuntimeConfig()
  const oauth2Client = new google.auth.OAuth2(
    config.oauth.google.clientId,
    config.oauth.google.clientSecret
  )

  oauth2Client.setCredentials({
    access_token: user.googleAccessToken,
    refresh_token: user.googleRefreshToken
  })

  oauth2Client.on('tokens', async (tokens) => {
    await db.update(users).set({
      googleAccessToken: tokens.access_token || user.googleAccessToken,
      googleRefreshToken: tokens.refresh_token || user.googleRefreshToken,
      googleTokenExpiresAt: tokens.expiry_date
        ? Math.floor(tokens.expiry_date / 1000)
        : user.googleTokenExpiresAt
    }).where(eq(users.id, userId))
  })

  const calendar = google.calendar({ version: 'v3', auth: oauth2Client })

  try {
    const response = await calendar.events.list({
      calendarId: 'primary',
      timeMin,
      timeMax,
      singleEvents: true,
      orderBy: 'startTime',
      maxResults: 100
    })

    return {
      connected: true,
      events: (response.data.items || []).map(evt => ({
        id: evt.id,
        summary: evt.summary,
        start: evt.start?.dateTime || evt.start?.date,
        end: evt.end?.dateTime || evt.end?.date,
        allDay: !!evt.start?.date,
        htmlLink: evt.htmlLink
      }))
    }
  } catch (error: unknown) {
    const code = (error as { code?: number }).code
    if (code === 401 || code === 403) {
      return { events: [], connected: false, error: 'Token expired. Please re-authenticate.' }
    }
    throw error
  }
})
