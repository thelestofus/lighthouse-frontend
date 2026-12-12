import { useState } from 'react'
import { periodRange } from '../../../lib/usagePeriod'
import type { UsagePeriod, UsageRange } from '../../../lib/usagePeriod'
import { todayIso } from '../../../services/api-pages'

export interface PeriodRange {
  period: UsagePeriod
  setPeriod: (period: UsagePeriod) => void
  custom: UsageRange
  setCustom: (range: UsageRange) => void
  range: UsageRange
  today: string
}

export function usePeriodRange(): PeriodRange {
  const today = todayIso()
  const [period, setPeriod] = useState<UsagePeriod>('week')
  const [custom, setCustom] = useState<UsageRange>(() => periodRange('week', today))
  const range = period === 'custom' ? custom : periodRange(period, today)
  return { period, setPeriod, custom, setCustom, range, today }
}
