import type { I18n } from '../../i18n/I18nProvider'
import type { FactValue } from '../../services/types/employee-records'

export function formatFactValue(value: FactValue, { t, fmt }: Pick<I18n, 't' | 'fmt'>): string {
  if (typeof value === 'number') return fmt.integer(value)
  if (typeof value === 'string') return t(value)
  if ('date' in value) return fmt.date(value.date)
  return fmt.percent(value.percent, 0)
}
