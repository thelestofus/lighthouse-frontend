import { useState } from 'react'
import { reportRange } from '../../lib/reportPeriod'
import type { ReportPeriod } from '../../lib/reportPeriod'
import { todayIso } from '../../services/api-pages'
import type { ReportRange } from '../../services/types/analytics'

export interface ReportPeriodState {
  period: ReportPeriod
  setPeriod: (period: ReportPeriod) => void
  range: ReportRange | null
}

export function useReportPeriod(): ReportPeriodState {
  const [period, setPeriod] = useState<ReportPeriod>('all')
  return { period, setPeriod, range: reportRange(period, todayIso()) }
}
