import type { I18n } from '../../../i18n/context'
import type { EmployeeCourseObligation } from '../../../services/types/employee-records'

export function obligationLabel(obligation: EmployeeCourseObligation, { t, fmt }: I18n): string {
  if (obligation.state === 'Completed') return t('Mandatory · completed')
  if (!obligation.due) return t('Mandatory course')
  const date = fmt.date(obligation.due)
  return obligation.state === 'Non-Compliant' ? t('Mandatory · overdue (due {0})', date) : t('Mandatory, due {0}', date)
}
