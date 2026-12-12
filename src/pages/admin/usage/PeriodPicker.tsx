import { useI18n } from '../../../i18n/useI18n'
import type { UsagePeriod } from '../../../lib/usagePeriod'
import { CustomRange } from './CustomRange'
import type { PeriodRange } from './usePeriodRange'
import styles from './Usage.module.css'

const PERIODS: readonly (readonly [UsagePeriod, string])[] = [['today', 'Today'], ['week', 'Last 7 days'], ['month', 'Last 30 days'], ['custom', 'Custom period']]

export function PeriodPicker({ value }: { value: PeriodRange }) {
  const { t } = useI18n()
  return (
    <div className={styles.periodBar}>
      <div role="group" aria-label={t('Period')} className={styles.periods}>
        {PERIODS.map(([period, label]) => (
          <button key={period} type="button" aria-pressed={value.period === period} className={styles.period} onClick={() => value.setPeriod(period)}>{t(label)}</button>
        ))}
      </div>
      {value.period === 'custom' && <CustomRange applied={value.custom} today={value.today} onRange={value.setCustom} />}
    </div>
  )
}
