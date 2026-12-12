import { useMemo } from 'react'
import { useI18n } from '../i18n/useI18n'
import { deadlineFacts } from '../lib/homeFacts'
import { dataSource } from '../services/client'
import type { EmployeeHome } from '../services/home'
import { useInsight } from './useInsight'

export function useHomeExplanation(home: EmployeeHome, open: boolean) {
  const { fmt } = useI18n()
  const facts = useMemo(() => (open && dataSource() === 'api' ? deadlineFacts(home, fmt) : null), [home, open, fmt])
  const explanation = useInsight('explanation', facts, `deadline:${home.referenceDate}:${home.deadline.due}`)
  return { explanation, active: facts !== null }
}
