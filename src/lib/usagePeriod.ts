export type UsagePeriod = 'today' | 'week' | 'month'

const DAYS: Record<UsagePeriod, number> = { today: 1, week: 7, month: 30 }

export function periodRange(period: UsagePeriod, today: string): { from: string; to: string } {
  const start = new Date(`${today}T00:00:00Z`)
  start.setUTCDate(start.getUTCDate() - (DAYS[period] - 1))
  return { from: start.toISOString().slice(0, 10), to: today }
}
