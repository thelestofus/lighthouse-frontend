import type { DashboardScope } from '../../../services/types/training-ops'

type Translate = (text: string, ...args: (string | number)[]) => string

export function headlineTitle(scope: DashboardScope, rate: string, t: Translate): string {
  if (scope.personId !== undefined) return t('{0} of this person\'s obligations are compliant', rate)
  const unit = scope.businessUnit === null ? null : t(scope.businessUnit)
  if (scope.category === 'KLx_Int') return unit === null ? t('{0} of internal employees are compliant', rate) : t('{0} of internal {1} employees are compliant', rate, unit)
  if (scope.category === 'KLx_Ext') return unit === null ? t('{0} of external employees are compliant', rate) : t('{0} of external {1} employees are compliant', rate, unit)
  return unit === null ? t('{0} of employees are compliant', rate) : t('{0} of {1} employees are compliant', rate, unit)
}

export function peopleText(scope: DashboardScope, t: Translate): string {
  if (scope.personName !== undefined) return t('People: {0}', scope.personName)
  if (scope.category === 'KLx_Int') return t('People: Internal')
  if (scope.category === 'KLx_Ext') return t('People: External')
  return t('People: Internal and external')
}
