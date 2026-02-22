export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount)
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('default', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

export function dateToWeek(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00')
  const dayOfWeek = d.getDay() || 7
  d.setDate(d.getDate() + 4 - dayOfWeek)
  const yearStart = new Date(d.getFullYear(), 0, 1)
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)
  return `${d.getFullYear()}-W${String(weekNo).padStart(2, '0')}`
}

export function weekToDate(weekStr: string): string {
  const [yearStr, wStr] = weekStr.split('-W')
  const year = Number(yearStr)
  const week = Number(wStr)
  const jan4 = new Date(year, 0, 4)
  const dayOfWeek = jan4.getDay() || 7
  const monday = new Date(jan4)
  monday.setDate(jan4.getDate() - dayOfWeek + 1 + (week - 1) * 7)
  return monday.toISOString().split('T')[0]
}

export function formatDeadline(deadline: string, type: string | null): string {
  const date = new Date(deadline + 'T00:00:00')
  switch (type) {
    case 'month':
      return date.toLocaleDateString('default', { year: 'numeric', month: 'long' })
    case 'week': {
      const weekStart = new Date(date)
      const day = weekStart.getDay()
      const diff = weekStart.getDate() - day + (day === 0 ? -6 : 1)
      weekStart.setDate(diff)
      const weekEnd = new Date(weekStart)
      weekEnd.setDate(weekEnd.getDate() + 6)
      return `Week of ${weekStart.toLocaleDateString('default', { month: 'short', day: 'numeric' })}`
    }
    case 'day':
    default:
      return formatDate(deadline)
  }
}
