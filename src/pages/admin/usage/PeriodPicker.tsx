import { PeriodPresets } from '../../../components/Period/PeriodPresets'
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
      <PeriodPresets options={PERIODS.map(([key, label]) => ({ key, label: t(label) }))} value={value.period} onSelect={value.setPeriod} />
      {value.period === 'custom' && <CustomRange applied={value.custom} today={value.today} onRange={value.setCustom} />}
    </div>
  )
}
