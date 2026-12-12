import { useI18n } from '../../../i18n/useI18n'
import type { UsagePeriod } from '../../../lib/usagePeriod'
import styles from './Usage.module.css'

const PERIODS: readonly (readonly [UsagePeriod, string])[] = [['today', 'Today'], ['week', 'Last 7 days'], ['month', 'Last 30 days']]

export function PeriodPicker({ value, onChange }: { value: UsagePeriod; onChange: (period: UsagePeriod) => void }) {
  const { t } = useI18n()
  return (
    <div role="group" aria-label={t('Period')} className={styles.periods}>
      {PERIODS.map(([period, label]) => (
        <button key={period} type="button" aria-pressed={value === period} className={styles.period} onClick={() => onChange(period)}>{t(label)}</button>
      ))}
    </div>
  )
}
