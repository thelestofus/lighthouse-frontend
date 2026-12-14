import type { ReportRange } from '../services/types/analytics'
import { lastDays } from './usagePeriod'

export type ReportPeriod = 'all' | 'year' | 'quarter'

const QUARTER_DAYS = 90

function dayAfterOneYearBefore(today: string): string {
  const start = new Date(`${today}T00:00:00Z`)
  start.setUTCFullYear(start.getUTCFullYear() - 1)
  start.setUTCDate(start.getUTCDate() + 1)
  return start.toISOString().slice(0, 10)
}

export function reportRange(period: ReportPeriod, today: string): ReportRange | null {
  if (period === 'year') return { from: dayAfterOneYearBefore(today), to: today }
  if (period === 'quarter') return lastDays(QUARTER_DAYS, today)
  return null
}
