import { useI18n } from '../../i18n/useI18n'
import styles from './PeriodPresets.module.css'

export interface PeriodOption<T extends string> {
  key: T
  label: string
}

export interface PeriodPresetsProps<T extends string> {
  options: readonly PeriodOption<T>[]
  value: T
  onSelect: (key: T) => void
}

export function PeriodPresets<T extends string>({ options, value, onSelect }: PeriodPresetsProps<T>) {
  const { t } = useI18n()
  return (
    <div role="group" aria-label={t('Period')} className={styles.periods}>
      {options.map((option) => (
        <button key={option.key} type="button" aria-pressed={value === option.key} className={styles.period} onClick={() => onSelect(option.key)}>
          {option.label}
        </button>
      ))}
    </div>
  )
}
