export type UsagePreset = 'today' | 'week' | 'month'
export type UsagePeriod = UsagePreset | 'custom'
export type UsageRange = { from: string; to: string }
export type UsageRangeProblem = 'order' | 'future' | 'tooLong'

const DAYS: Record<UsagePreset, number> = { today: 1, week: 7, month: 30 }
const MS_PER_DAY = 86_400_000

export const MAX_USAGE_DAYS = 92

export function lastDays(days: number, today: string): UsageRange {
  const start = new Date(`${today}T00:00:00Z`)
  start.setUTCDate(start.getUTCDate() - (days - 1))
  return { from: start.toISOString().slice(0, 10), to: today }
}

export function periodRange(period: UsagePreset, today: string): UsageRange {
  return lastDays(DAYS[period], today)
}

export function checkUsageRange(range: UsageRange, today: string): UsageRangeProblem | null {
  if (range.from > range.to) return 'order'
  if (range.to > today) return 'future'
  const days = (Date.parse(`${range.to}T00:00:00Z`) - Date.parse(`${range.from}T00:00:00Z`)) / MS_PER_DAY + 1
  return days > MAX_USAGE_DAYS ? 'tooLong' : null
}
