import type { Goal } from './useGoals'

export interface GoogleCalendarEvent {
  id: string
  summary: string
  start: string
  end: string
  allDay: boolean
  htmlLink: string
}

export function useCalendar() {
  const currentDate = ref(new Date())

  const currentYear = computed(() => currentDate.value.getFullYear())
  const currentMonth = computed(() => currentDate.value.getMonth())

  const monthLabel = computed(() => {
    return currentDate.value.toLocaleString('default', { month: 'long', year: 'numeric' })
  })

  function nextMonth() {
    const d = new Date(currentDate.value)
    d.setMonth(d.getMonth() + 1)
    currentDate.value = d
  }

  function prevMonth() {
    const d = new Date(currentDate.value)
    d.setMonth(d.getMonth() - 1)
    currentDate.value = d
  }

  function goToToday() {
    currentDate.value = new Date()
  }

  const calendarDays = computed(() => {
    const year = currentYear.value
    const month = currentMonth.value

    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)

    // Get Monday as start of week (ISO)
    let startOffset = firstDay.getDay() - 1
    if (startOffset < 0) startOffset = 6

    const days: Date[] = []

    // Previous month padding
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = new Date(year, month, -i)
      days.push(d)
    }

    // Current month
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push(new Date(year, month, i))
    }

    // Next month padding to fill 6 rows
    while (days.length < 42) {
      const lastDate = days[days.length - 1]
      const next = new Date(lastDate)
      next.setDate(next.getDate() + 1)
      days.push(next)
    }

    return days
  })

  const timeRange = computed(() => {
    const days = calendarDays.value
    return {
      timeMin: days[0].toISOString(),
      timeMax: new Date(days[days.length - 1].getTime() + 86400000).toISOString()
    }
  })

  function isSameDay(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear()
      && a.getMonth() === b.getMonth()
      && a.getDate() === b.getDate()
  }

  function getWeekNumber(d: Date): number {
    const date = new Date(d.getTime())
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() + 3 - (date.getDay() + 6) % 7)
    const week1 = new Date(date.getFullYear(), 0, 4)
    return 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7)
  }

  function isSameWeek(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear() && getWeekNumber(a) === getWeekNumber(b)
  }

  function getGoalsForDay(allGoals: Goal[], date: Date): Goal[] {
    return allGoals.filter((goal) => {
      if (!goal.deadline) return false
      const dl = new Date(goal.deadline + 'T00:00:00')

      switch (goal.deadlineType) {
        case 'day':
          return isSameDay(dl, date)
        case 'week':
          return isSameWeek(dl, date)
        case 'month':
          return dl.getFullYear() === date.getFullYear()
            && dl.getMonth() === date.getMonth()
        default:
          return isSameDay(dl, date)
      }
    })
  }

  function getEventsForDay(events: GoogleCalendarEvent[], date: Date): GoogleCalendarEvent[] {
    return events.filter((evt) => {
      const start = new Date(evt.start)
      if (evt.allDay) {
        return isSameDay(start, date)
      }
      return isSameDay(start, date)
    })
  }

  return {
    currentDate,
    currentYear,
    currentMonth,
    monthLabel,
    calendarDays,
    timeRange,
    nextMonth,
    prevMonth,
    goToToday,
    getGoalsForDay,
    getEventsForDay,
    isSameDay
  }
}
